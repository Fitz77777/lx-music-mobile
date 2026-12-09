import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, View, type View as ViewType } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import GlassSurface from '@/components/ios/Glass'
import CoverArt from '@/components/ios/CoverArt'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { useMyList } from '@/store/list/hook'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import { getListMusics } from '@/core/list'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'
import { LIST_IDS } from '@/config/constant'
import { getSongListSetting } from '@/utils/data'
import OpenList, { type OpenListType } from '../SongList/HeaderBar/OpenList'

import ListMenu, { type ListMenuType, type Position } from './MyList/ListMenu'
import ListNameEdit, { type ListNameEditType } from './MyList/ListNameEdit'
import ListMusicSort, { type ListMusicSortType } from './MyList/ListMusicSort'
import ListPositionModal, { type ListPositionModalType } from './MyList/ListPositionModal'
import DuplicateMusic, { type DuplicateMusicType } from './MyList/DuplicateMusic'
import ListImportExport, { type ListImportExportType } from './MyList/ListImportExport'
import { handleRemove, handleSync } from './MyList/listAction'
import usePadMetrics from '@/utils/hooks/usePadMetrics'

const HeadphonesIcon = ({ size, color }: { size: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 14v-2a8 8 0 0 1 16 0v2" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Path d="M3 14.5h5v7H5a2 2 0 0 1-2-2v-5ZM21 14.5h-5v7h3a2 2 0 0 0 2-2v-5Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
  </Svg>
)

const GearIcon = ({ size, color }: { size: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" stroke={color} strokeWidth={1.8} />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2.06 2.06 0 1 1-2.91 2.91l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2.06 2.06 0 1 1-4.12 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2.06 2.06 0 1 1-2.91-2.91l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2.06 2.06 0 1 1 0-4.12h.09a1.7 1.7 0 0 0 1.56-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2.06 2.06 0 1 1 2.91-2.91l.06.06a1.7 1.7 0 0 0 1.87.34h.08a1.7 1.7 0 0 0 1.03-1.56V3a2.06 2.06 0 1 1 4.12 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2.06 2.06 0 1 1 2.91 2.91l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.56 1.03H21a2.06 2.06 0 1 1 0 4.12h-.09a1.7 1.7 0 0 0-1.51 1.03Z" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
)

const HeartIcon = ({ size, color }: { size: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
  </Svg>
)

const NoteIcon = ({ size, color }: { size: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18V5l12-2v13" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M9 18a3 3 0 1 1-3-3M21 16a3 3 0 1 1-3-3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
)

const MineListRow = ({ list, count, pic, onPress, onMore }: {
  list: LX.List.MyListInfo
  count: number
  pic?: string
  onPress: () => void
  onMore: (rowRef: React.RefObject<ViewType>) => void
}) => {
  const { colors } = useIOSTheme()
  const t = useI18n()
  const rowRef = useRef<ViewType>(null)

  return (
    <Pressable
      ref={rowRef}
      onPress={onPress}
      onLongPress={() => { onMore(rowRef) }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 62,
        paddingHorizontal: 12,
        marginHorizontal: 4,
        borderRadius: 20,
        backgroundColor: pressed ? colors.press : 'transparent',
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <CoverArt url={pic} seed={list.name} size={44} radius={13}>
        {pic
          ? null
          : (
              <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                <NoteIcon size={20} color="rgba(70,70,80,0.55)" />
              </View>
            )}
      </CoverArt>
      <View style={{ flex: 1, minWidth: 0 }}>
        <IOSText size={16} weight="600" numberOfLines={1}>{list.name}</IOSText>
        <IOSText size={12.5} color={colors.secondaryLabel} style={{ marginTop: 2 }}>
          {t('list_song_count', { count })}
        </IOSText>
      </View>
      <Pressable
        hitSlop={8}
        onPress={() => { onMore(rowRef) }}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
      >
        <IOSIcon name="dots-vertical" size={18} color={colors.tertiaryLabel} />
      </Pressable>
    </Pressable>
  )
}

const MineCard = ({ icon, title, count, onPress }: {
  icon: React.ReactNode
  title: string
  count: string
  onPress: () => void
}) => {
  const { colors } = useIOSTheme()
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <GlassSurface radius={26} intensity="regular" shadow="chip" contentStyle={{ padding: 18, minHeight: 112, justifyContent: 'space-between' }}>
        <View>{icon}</View>
        <View>
          <IOSText size={17} weight="600" numberOfLines={1}>{title}</IOSText>
          <IOSText size={12.5} color={colors.secondaryLabel} style={{ marginTop: 3 }}>
            {count}
          </IOSText>
        </View>
      </GlassSurface>
    </Pressable>
  )
}

/**
 * iOS 26「我的」页：试听列表 / 我的收藏两张玻璃卡片 + 自建歌单列表。
 * 点击任一歌单推入本地歌单详情页（新 iOS26 列表页）。
 */
export default () => {
  const { pagePadding, titleSize } = usePadMetrics()
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const lists = useMyList()
  const bottomInset = useIOSHomeBottomInset()
  const [listMeta, setListMeta] = useState<Record<string, { count: number, pic?: string }>>({})

  const listMenuRef = useRef<ListMenuType>(null)
  const listNameEditRef = useRef<ListNameEditType>(null)
  const listMusicSortRef = useRef<ListMusicSortType>(null)
  const listPositionModalRef = useRef<ListPositionModalType>(null)
  const duplicateMusicRef = useRef<DuplicateMusicType>(null)
  const listImportExportRef = useRef<ListImportExportType>(null)
  const openListRef = useRef<OpenListType>(null)

  const reload = useCallback(() => {
    void Promise.all(lists.map(async list => {
      const musics = await getListMusics(list.id)
      return [list.id, {
        count: musics.length,
        // 收藏/导入时保存的封面优先，其次取第一张有图的歌曲封面
        pic: ('picUrl' in list ? list.picUrl : undefined) ?? musics.find(item => item.meta.picUrl)?.meta.picUrl ?? undefined,
      }] as const
    })).then(entries => {
      const next: Record<string, { count: number, pic?: string }> = {}
      entries.forEach(([id, info]) => { next[id] = info })
      setListMeta(next)
    })
  }, [lists])

  useEffect(() => {
    reload()
    const onMusicUpdate = () => { reload() }
    global.app_event.on('myListMusicUpdate', onMusicUpdate)
    global.state_event.on('mylistUpdated', onMusicUpdate)
    return () => {
      global.app_event.off('myListMusicUpdate', onMusicUpdate)
      global.state_event.off('mylistUpdated', onMusicUpdate)
    }
  }, [reload])

  const openList = (id: string, title: string) => {
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushListDetailScreen(componentId, id, title)
  }

  const showMenu = (listInfo: LX.List.MyListInfo, index: number, rowRef: React.RefObject<ViewType>) => {
    rowRef.current?.measureInWindow((x, y, w, h) => {
      const position: Position = { x: Math.ceil(x), y: Math.ceil(y), w: Math.ceil(w), h: Math.ceil(h) }
      listMenuRef.current?.show({ listInfo, index }, position)
    })
  }

  const userLists = lists.slice(2)

  // 用歌单广场当前选中的音源打开在线歌单（ID / 链接）
  const showOpenList = useCallback(() => {
    void getSongListSetting().then(info => {
      openListRef.current?.setInfo(info.source)
      openListRef.current?.show()
    })
  }, [])

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomInset + 12 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: pagePadding, paddingTop: 4 }}>
          <IOSText size={titleSize} weight="700" style={{ flex: 1, letterSpacing: -0.4 }}>{t('mine')}</IOSText>
          <Pressable
            onPress={() => { setNavActiveId('nav_setting') }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('nav_setting')}
            style={({ pressed }) => ({
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.press : 'transparent',
            })}
          >
            <GearIcon size={23} color={colors.label} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 14, paddingHorizontal: 20, marginTop: 18 }}>
          <MineCard
            icon={<HeadphonesIcon size={28} color={accent} />}
            title={t('list_name_default')}
            count={t('list_song_count', { count: listMeta[LIST_IDS.DEFAULT]?.count ?? 0 })}
            onPress={() => { openList(LIST_IDS.DEFAULT, t('list_name_default')) }}
          />
          <MineCard
            icon={<HeartIcon size={28} color={accent} />}
            title={t('list_name_love')}
            count={t('list_song_count', { count: listMeta[LIST_IDS.LOVE]?.count ?? 0 })}
            onPress={() => { openList(LIST_IDS.LOVE, t('list_name_love')) }}
          />
        </View>

        <View style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          marginTop: 28,
          marginBottom: 8,
        }}>
          <IOSText size={20} weight="700">{t('my_list')} ({userLists.length})</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Pressable onPress={showOpenList} hitSlop={8}>
              <IOSText size={14} weight="500" color={colors.secondaryLabel}>{t('songlist_open_playlist')}</IOSText>
            </Pressable>
            <Pressable onPress={() => { listNameEditRef.current?.showCreate(userLists.length) }} hitSlop={8}>
              <IOSText size={14} weight="500" color={accent}>+ {t('list_create')}</IOSText>
            </Pressable>
          </View>
        </View>

        <View style={{ paddingHorizontal: 8 }}>
          {
            userLists.map((list, index) => (
              <MineListRow
                key={list.id}
                list={list}
                count={listMeta[list.id]?.count ?? 0}
                pic={listMeta[list.id]?.pic}
                onPress={() => { openList(list.id, list.name) }}
                onMore={(rowRef) => { showMenu(list, index + 2, rowRef) }}
              />
            ))
          }
          {
            userLists.length == 0
              ? (
                  <View style={{ paddingVertical: 34, alignItems: 'center' }}>
                    <IOSText size={13} color={colors.tertiaryLabel}>{t('list_empty_tip')}</IOSText>
                  </View>
                )
              : null
          }
        </View>
      </ScrollView>

      <ListNameEdit ref={listNameEditRef} />
      <ListMusicSort ref={listMusicSortRef} />
      <ListPositionModal ref={listPositionModalRef} />
      <DuplicateMusic ref={duplicateMusicRef} />
      <ListImportExport ref={listImportExportRef} />
      <OpenList ref={openListRef} hideButton />
      <ListMenu
        ref={listMenuRef}
        onNew={index => listNameEditRef.current?.showCreate(index)}
        onRename={info => listNameEditRef.current?.show(info)}
        onSort={info => listMusicSortRef.current?.show(info)}
        onDuplicateMusic={info => duplicateMusicRef.current?.show(info)}
        onImport={(info, position) => listImportExportRef.current?.import(info, position)}
        onExport={(info, position) => listImportExportRef.current?.export(info, position)}
        onRemove={info => { handleRemove(info) }}
        onSync={info => { handleSync(info) }}
        onSelectLocalFile={(info, position) => listImportExportRef.current?.selectFile(info, position)}
        onListPosition={(info, position) => listPositionModalRef.current?.show(info, position)}
      />
    </View>
  )
}
