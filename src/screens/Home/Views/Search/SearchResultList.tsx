import { forwardRef, useImperativeHandle, useRef, useState, useCallback, memo } from 'react'
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native'
import musicSdk from '@/utils/musicSdk'
import IOSText from '@/components/ios/Text'
import Image from '@/components/common/Image'
import Badge from '@/components/common/Badge'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'

type SearchType = 'artist' | 'album'

/** 歌手/专辑结果缓存：切回同一个关键词+音源时直接复用，避免重复请求和列表闪烁 */
interface ResultCacheEntry {
  list: ListItem[]
  page: number
  hasMore: boolean
}
const resultCache = new Map<string, ResultCacheEntry>()
const RESULT_CACHE_LIMIT = 8
const cacheKey = (type: SearchType, source: string, text: string) => `${type}|${source}|${text}`

const readCache = (type: SearchType, source: string, text: string) => resultCache.get(cacheKey(type, source, text))
const writeCache = (type: SearchType, source: string, text: string, entry: ResultCacheEntry) => {
  const key = cacheKey(type, source, text)
  // 简单的 LRU：超出上限就丢掉最早的一条
  if (!resultCache.has(key) && resultCache.size >= RESULT_CACHE_LIMIT) {
    const oldest = resultCache.keys().next().value
    if (oldest != null) resultCache.delete(oldest)
  }
  resultCache.delete(key)
  resultCache.set(key, entry)
}

interface ArtistItem {
  id: number | string
  name: string
  picUrl: string
  alias?: string[]
  albumSize?: number
  musicSize?: number
  source: string
}

interface AlbumItem {
  id: number | string
  name: string
  picUrl: string
  artistName: string
  artistId?: string | number
  size?: number
  publishTime?: string
  source: string
}

type ListItem = ArtistItem | AlbumItem

interface SearchResult {
  list: ListItem[]
  total: number
  allPage: number
  limit: number
  source: string
}

export interface SearchResultListType {
  loadList: (text: string, source: string) => void
}

interface SearchResultListProps {
  searchType: SearchType
}

const IMG_SIZE = 52

const ARTIST_ALBUM_SOURCES: LX.OnlineSource[] = ['kw', 'wy', 'tx', 'kg', 'mg']

const handleItemPress = (searchType: SearchType, item: ListItem) => {
  const componentId = commonState.componentIds.home
  if (!componentId) return

  if (searchType === 'artist') {
    navigations.pushArtistDetailScreen(componentId, { id: String(item.id), name: item.name, source: item.source })
  } else {
    const albumItem = item as AlbumItem
    navigations.pushAlbumDetailScreen(componentId, {
      id: String(albumItem.id),
      name: albumItem.name,
      author: albumItem.artistName,
      img: albumItem.picUrl,
      size: albumItem.size,
      publishTime: albumItem.publishTime ? new Date(albumItem.publishTime).getTime() : undefined,
      source: albumItem.source,
    })
  }
}

const ArtistItemComp = memo(({ item, showSource }: { item: ArtistItem, showSource: boolean }) => {
  const { colors, spacing } = useIOSTheme()
  const t = useI18n()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const alias = item.alias?.length ? item.alias.join('/') : ''
  const countInfo = (item.albumSize != null || item.musicSize != null)
    ? t('search_artist_count', { album: item.albumSize ?? 0, music: item.musicSize ?? 0 })
    : ''

  return (
    <TouchableOpacity
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
      }}
      activeOpacity={0.6}
      onPress={() => { handleItemPress('artist', item) }}
    >
      <Image
        url={item.picUrl}
        style={{
          width: IMG_SIZE,
          height: IMG_SIZE,
          borderRadius: IMG_SIZE / 2,
          backgroundColor: colors.tertiaryFill,
        }}
        resizeMode="cover"
      />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <IOSText variant="body" numberOfLines={1}>{item.name}</IOSText>
        {alias ? <IOSText variant="footnote" color={colors.secondaryLabel} numberOfLines={1}>{alias}</IOSText> : null}
        {countInfo ? <IOSText variant="caption1" color={colors.secondaryLabel} numberOfLines={1}>{countInfo}</IOSText> : null}
      </View>
      {showSource ? <Badge type="tertiary">{t(`source_${sourceNameType}_${item.source}` as 'source_alias_wy')}</Badge> : null}
    </TouchableOpacity>
  )
})

const AlbumItemComp = memo(({ item, showSource }: { item: AlbumItem, showSource: boolean }) => {
  const sourceNameType = useSettingValue('common.sourceNameType')
  const t = useI18n()
  const { colors, spacing } = useIOSTheme()

  return (
    <TouchableOpacity
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
      }}
      activeOpacity={0.6}
      onPress={() => { handleItemPress('album', item) }}
    >
      <Image
        url={item.picUrl}
        style={{
          width: IMG_SIZE,
          height: IMG_SIZE,
          borderRadius: 8,
          backgroundColor: colors.tertiaryFill,
        }}
        resizeMode="cover"
      />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <IOSText variant="body" numberOfLines={1}>{item.name}</IOSText>
        {item.artistName ? <IOSText variant="footnote" color={colors.secondaryLabel} numberOfLines={1}>{item.artistName}</IOSText> : null}
        {item.publishTime ? (
          <IOSText variant="caption1" color={colors.secondaryLabel}>{item.publishTime}</IOSText>
        ) : null}
      </View>
      {showSource ? <Badge type="tertiary">{t(`source_${sourceNameType}_${item.source}` as 'source_alias_wy')}</Badge> : null}
    </TouchableOpacity>
  )
})

export default forwardRef<SearchResultListType, SearchResultListProps>(({ searchType }, ref) => {
  const [list, setList] = useState<ListItem[]>([])
  const [showSource, setShowSource] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const searchInfoRef = useRef({ text: '', page: 1, hasMore: true, source: 'kw' as string })
  // 当前列表（写缓存时要用，避免在 setState 回调里做副作用）
  const listRef = useRef<ListItem[]>([])
  // 用 ref 做并发锁，避免 onEndReached 连发时重复请求同一页
  const loadingRef = useRef(false)
  // 请求序号，用于丢弃过期响应
  const genRef = useRef(0)
  const { colors, accent, spacing } = useIOSTheme()
  const bottomInset = useIOSHomeBottomInset()

  const doSearch = useCallback(async(text: string, page: number, source: string): Promise<SearchResult> => {
    if (source === 'all') {
      const tasks = ARTIST_ALBUM_SOURCES.map(async(s) => {
        const sdk = musicSdk[s] as any
        const method = searchType === 'artist' ? sdk.musicSearch.searchArtist : sdk.musicSearch.searchAlbum
        return (method.call(sdk.musicSearch, text, page) as Promise<SearchResult>).catch(() => ({ list: [], total: 0, allPage: 0, limit: 20, source: s }))
      })
      return Promise.all(tasks).then(results => ({
        list: results.flatMap(r => r.list),
        total: results.reduce((sum, r) => sum + r.total, 0),
        allPage: Math.max(...results.map(r => r.allPage)),
        limit: 20,
        source: 'all',
      }))
    }
    const sdk = musicSdk[source as keyof typeof musicSdk] as any
    if (!sdk?.musicSearch) return Promise.reject(new Error('source not found'))

    if (searchType === 'artist') {
      return sdk.musicSearch.searchArtist(text, page)
    } else {
      return sdk.musicSearch.searchAlbum(text, page)
    }
  }, [searchType])

  const handleLoad = useCallback((text: string, page: number, source: string, isRefresh = false) => {
    if (!isRefresh) {
      if (loadingRef.current || !searchInfoRef.current.hasMore) return
    }
    // 每次加载分配一个序号，新的搜索/刷新会让旧请求的结果失效，避免旧响应覆盖新列表
    const gen = ++genRef.current
    loadingRef.current = true
    setLoading(true)
    if (isRefresh) setRefreshing(true)

    doSearch(text, page, source).then(result => {
      if (gen !== genRef.current) return
      const next = isRefresh ? result.list : [...listRef.current, ...result.list]
      listRef.current = next
      setList(next)
      const nextPage = page + 1
      const hasMore = result.list.length > 0 && page < result.allPage
      searchInfoRef.current.page = nextPage
      searchInfoRef.current.hasMore = hasMore
      writeCache(searchType, source, text, { list: next, page: nextPage, hasMore })
    }).catch((err) => {
      if (gen !== genRef.current) return
      // 请求失败后停止自动翻页，否则列表为空时 onEndReached 会被反复触发，表现为一直刷新
      searchInfoRef.current.hasMore = false
      console.log('SearchResultList error:', err)
    }).finally(() => {
      if (gen !== genRef.current) return
      loadingRef.current = false
      setLoading(false)
      setRefreshing(false)
    })
  }, [doSearch, searchType])

  useImperativeHandle(ref, () => ({
    loadList(text: string, source: string) {
      // 聚合搜索时才展示来源标签，与歌曲/歌单列表保持一致
      setShowSource(source === 'all')
      const cached = readCache(searchType, source, text)
      if (cached) {
        listRef.current = cached.list
        setList(cached.list)
        searchInfoRef.current = { text, source, page: cached.page, hasMore: cached.hasMore }
        return
      }
      listRef.current = []
      setList([])
      searchInfoRef.current = { text, page: 1, hasMore: true, source }
      handleLoad(text, 1, source, true)
    },
  }))

  const handleRefresh = useCallback(() => {
    const { text, source } = searchInfoRef.current
    searchInfoRef.current.page = 1
    searchInfoRef.current.hasMore = true
    handleLoad(text, 1, source, true)
  }, [handleLoad])

  const handleLoadMore = useCallback(() => {
    const { text, page, source } = searchInfoRef.current
    handleLoad(text, page, source)
  }, [handleLoad])

  const renderItem = ({ item }: { item: ListItem }) => {
    if (searchType === 'artist') {
      return <ArtistItemComp item={item as ArtistItem} showSource={showSource} />
    }
    return <AlbumItemComp item={item as AlbumItem} showSource={showSource} />
  }

  const keyExtractor = (item: ListItem) => `${item.source}_${item.id}`

  return (
    <FlatList
      data={list}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.5}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: spacing.xxxl + bottomInset }}
      refreshControl={
        <RefreshControl
          colors={[accent]}
          tintColor={accent}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />
      }
      ListEmptyComponent={
        !loading ? (
          <View style={{ alignItems: 'center', paddingTop: 60 }}>
            <IOSText variant="body" color={colors.secondaryLabel}>No results</IOSText>
          </View>
        ) : null
      }
    />
  )
})
