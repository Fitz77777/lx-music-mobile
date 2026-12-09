import { memo, useMemo, useEffect, useRef, useState, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import Header from './components/Header'
import TabBar from './components/TabBar'
import CommentHot from './CommentHot'
import CommentNew from './CommentNew'
import { createStyle, toast } from '@/utils/tools'
import Text from '@/components/common/Text'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { COMPONENT_IDS } from '@/config/constant'
import { setComponentId } from '@/core/common'
import PageContent from '@/components/PageContent'
import playerState from '@/store/player/state'
import CoverArt from '@/components/ios/CoverArt'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useSettingValue } from '@/store/setting/hook'

type ActiveId = 'hot' | 'new'

const HotCommentPage = memo(({ activeId, musicInfo, onUpdateTotal }: {
  activeId: ActiveId
  musicInfo: LX.Music.MusicInfoOnline
  onUpdateTotal: (total: number) => void
}) => {
  const initedRef = useRef(false)
  const comment = useMemo(() => <CommentHot musicInfo={musicInfo} onUpdateTotal={onUpdateTotal} />, [musicInfo, onUpdateTotal])
  switch (activeId) {
    case 'hot':
      if (!initedRef.current) initedRef.current = true
      return comment
    default:
      return initedRef.current ? comment : null
  }
})

const NewCommentPage = memo(({ activeId, musicInfo, onUpdateTotal }: {
  activeId: ActiveId
  musicInfo: LX.Music.MusicInfoOnline
  onUpdateTotal: (total: number) => void
}) => {
  const initedRef = useRef(false)
  const comment = useMemo(() => <CommentNew musicInfo={musicInfo} onUpdateTotal={onUpdateTotal} />, [musicInfo, onUpdateTotal])
  switch (activeId) {
    case 'new':
      if (!initedRef.current) initedRef.current = true
      return comment
    default:
      return initedRef.current ? comment : null
  }
})

/** 评论页歌曲卡（原型 .cm-song） */
const SongCard = memo(({ musicInfo }: { musicInfo: LX.Music.MusicInfo }) => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const source = musicInfo.source
  const color = getSourceColor(source)
  const sourceName = source == 'local' ? t('source_local') : t(`source_${sourceNameType}_${source}` as 'source_alias_wy')
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginHorizontal: 20,
      marginTop: 6,
      paddingTop: 10,
      paddingBottom: 10,
      paddingLeft: 10,
      paddingRight: 12,
      borderRadius: 20,
      backgroundColor: colors.fill,
    }}>
      <CoverArt url={musicInfo.meta?.picUrl ?? undefined} seed={musicInfo.name} size={44} radius={12} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <IOSText size={15} weight="600" numberOfLines={1}>{musicInfo.name}</IOSText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <View style={{ paddingHorizontal: 4, borderRadius: 4, backgroundColor: color + '1F' }}>
            <IOSText size={9.5} weight="700" color={color} numberOfLines={1}>{sourceName}</IOSText>
          </View>
          <IOSText size={12} color={colors.secondaryLabel} numberOfLines={1}>{musicInfo.singer}</IOSText>
        </View>
      </View>
    </View>
  )
})

const TABS = [
  'hot',
  'new',
] as const
const getMusicInfo = (musicInfo: LX.Player.PlayMusic | null) => {
  if (!musicInfo) return null
  return 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
}
export default memo(({ componentId, embedded = false, onTotalChange }: {
  componentId: string
  /** 平板：嵌在浮层卡片里展示（非整页），不接管导航 */
  embedded?: boolean
  /** 评论总数变化（平板浮层的分段控件用来显示数量） */
  onTotalChange?: (total: number) => void
}) => {
  const [activeId, setActiveId] = useState<ActiveId>('hot')
  const [musicInfo, setMusicInfo] = useState<LX.Music.MusicInfo | null>(getMusicInfo(playerState.playMusicInfo.musicInfo))
  const t = useI18n()
  const [total, setTotal] = useState({ hot: 0, new: 0 })

  useEffect(() => {
    onTotalChange?.(total.hot || total.new)
  }, [onTotalChange, total.hot, total.new])

  useEffect(() => {
    if (embedded) return
    setComponentId(COMPONENT_IDS.comment, componentId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tabs = useMemo(() => {
    return [
      { id: TABS[0], label: t('comment_tab_hot', { total: '' }).trim() },
      { id: TABS[1], label: t('comment_tab_new', { total: '' }).trim() },
    ] as const
  }, [t])

  const toggleTab = useCallback((id: ActiveId) => {
    setActiveId(id)
  }, [])

  const refreshComment = useCallback(() => {
    if (!playerState.playMusicInfo.musicInfo) return
    let playerMusicInfo = playerState.playMusicInfo.musicInfo
    if ('progress' in playerMusicInfo) playerMusicInfo = playerMusicInfo.metadata.musicInfo

    if (musicInfo && musicInfo.id == playerMusicInfo.id) {
      toast(t('comment_refresh', { name: musicInfo.name }))
      return
    }
    setMusicInfo(playerMusicInfo)
  }, [musicInfo, t])

  const setHotTotal = useCallback((total: number) => {
    setTotal(totalInfo => ({ ...totalInfo, hot: total }))
  }, [])
  const setNewTotal = useCallback((total: number) => {
    setTotal(totalInfo => ({ ...totalInfo, new: total }))
  }, [])

  const commentComponent = useMemo(() => {
    return (
      <View style={styles.container}>
        <TabBar
          tabs={tabs}
          activeId={activeId}
          onTabChange={toggleTab}
          onRefresh={refreshComment}
        />
        <View style={{ flex: 1 }}>
          <View
            style={[StyleSheet.absoluteFill, { opacity: activeId == 'hot' ? 1 : 0 }]}
            pointerEvents={activeId == 'hot' ? 'auto' : 'none'}
          >
            <HotCommentPage activeId={activeId} musicInfo={musicInfo as LX.Music.MusicInfoOnline} onUpdateTotal={setHotTotal} />
          </View>
          <View
            style={[StyleSheet.absoluteFill, { opacity: activeId == 'new' ? 1 : 0 }]}
            pointerEvents={activeId == 'new' ? 'auto' : 'none'}
          >
            <NewCommentPage activeId={activeId} musicInfo={musicInfo as LX.Music.MusicInfoOnline} onUpdateTotal={setNewTotal} />
          </View>
        </View>
      </View>
    )
  }, [activeId, musicInfo, refreshComment, setHotTotal, setNewTotal, tabs, toggleTab])

  if (embedded) {
    // 平板的浮层头部由 SidePanel 提供（队列 / 评论分段 + 关闭），
    // 这里只放歌曲卡与评论列表，背景透明，贴合白色浮层面板。
    return (
      <View style={{ flex: 1 }}>
        {
          musicInfo == null
            ? null
            : musicInfo.source == 'local'
              ? (
                  <View style={{ ...styles.container, alignItems: 'center', justifyContent: 'center' }}>
                    <Text>{t('comment_not support')}</Text>
                  </View>
                )
              : <>
                  <SongCard musicInfo={musicInfo} />
                  {commentComponent}
                </>
        }
      </View>
    )
  }

  return (
    <PageContent safeArea={false}>
      <View style={{ flex: 1 }}>
      {
        musicInfo == null
          ? null
          : <>
            <Header componentId={componentId} count={total.hot || total.new} />
            <SongCard musicInfo={musicInfo} />
            {
              musicInfo.source == 'local'
                ? (
                <View style={{ ...styles.container, alignItems: 'center', justifyContent: 'center' }}>
                  <Text>{t('comment_not support')}</Text>
                </View>
                  )
                : commentComponent
            }
        </>
      }
      </View>
    </PageContent>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
  },
})
