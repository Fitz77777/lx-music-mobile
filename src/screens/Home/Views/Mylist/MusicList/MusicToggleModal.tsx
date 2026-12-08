import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'

import Image from '@/components/common/Image'
import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSIcon from '@/components/ios/Icon'
import { getSourceColor } from '@/components/ios/sourceColor'
import IOSText from '@/components/ios/Text'
import { useSourceListI18n } from '@/components/SourceSelector'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useUnmounted } from '@/utils/hooks'
import { searchMusic } from '@/utils/musicSdk'
import { toNewMusicInfo } from '@/utils'
import { toast } from '@/utils/tools'
import { getMusicUrlInfo } from '@/core/music'
import { pause, play } from '@/core/player/player'
import playerState from '@/store/player/state'
import {
  isPreviewPlayerSupported,
  onPreviewPlayerEvent,
  playPreview,
  stopPreview,
} from '@/utils/nativeModules/previewPlayer'
import { handleToggleSource } from './listAction'

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo
  listId: string
}

export interface MusicToggleModalType {
  show: (listInfo: SelectInfo) => void
}

export interface MusicToggleModalProps {
  /** 自定义确认行为；返回 true 时关闭面板。不传则按默认逻辑替换列表歌曲 */
  onConfirm?: (musicInfo: LX.Music.MusicInfoOnline) => boolean | Promise<boolean>
}

const ROW_HEIGHT = 62

/**
 * iOS 歌曲换源面板（原型 .sheet）。
 * 聚合搜索各音源的同名歌曲，用音源 chips 切换结果。
 * 点击候选只做「临时试听」：由独立的原生试听播放器出声，不会把候选歌曲变成正在播放的歌，
 * 也不动播放队列与「稍后播放」；试听时原曲临时暂停，取消 / 关闭后恢复原状，点「确认」才真正换源。
 */
export default forwardRef<MusicToggleModalType, MusicToggleModalProps>(({ onConfirm }, ref) => {
  const t = useI18n()
  const { colors, accent, spacing, withAlpha, radius } = useIOSTheme()
  const { height: windowHeight } = useWindowDimensions()
  const isUnmountedRef = useUnmounted()
  const requestIdRef = useRef(0)
  const infoRef = useRef<SelectInfo | null>(null)
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [sources, setSources] = useState<LX.OnlineSource[]>([])
  const [lists, setLists] = useState<Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>>>({})
  const [source, setSource] = useState<LX.OnlineSource | ''>('')
  const [selected, setSelected] = useState<LX.Music.MusicInfoOnline | null>(null)
  const [previewingId, setPreviewingId] = useState('')
  const [previewLoadingId, setPreviewLoadingId] = useState('')

  // 试听请求令牌：切歌 / 关闭时自增，丢弃过期的取 URL 结果
  const previewTokenRef = useRef(0)
  // 当前原生试听播放器里是哪首歌（'' = 没有）
  const previewingIdRef = useRef('')
  // 进入试听前主播放器是否在播（null = 本次面板还没试听过）
  const previewWasPlayingRef = useRef<boolean | null>(null)
  // 试听时是否真的暂停了主播放器，只有暂停过才需要恢复
  const mainPausedRef = useRef(false)

  const sourceList = useSourceListI18n(sources)
  const sourceLabel = sourceList.find(item => item.action == source)?.label ?? ''

  const loadData = useCallback((info: SelectInfo) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(false)
    setSources([])
    setLists({})
    setSource('')
    setSelected(null)
    searchMusic({
      name: info.musicInfo.name,
      singer: info.musicInfo.singer,
      source: '',
    }).then((result: Array<{ source: LX.OnlineSource, list: LX.Music.MusicInfoOnline[] }>) => {
      if (isUnmountedRef.current || requestId != requestIdRef.current) return
      const tags: LX.OnlineSource[] = []
      const nextLists: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>> = {}
      for (const item of result) {
        if (!item.list.length) continue
        tags.push(item.source)
        nextLists[item.source] = item.list.map(s => toNewMusicInfo(s) as LX.Music.MusicInfoOnline)
      }
      setSources(tags)
      setLists(nextLists)
      setSource(tags[0] ?? '')
      setLoading(false)
    }).catch(() => {
      if (isUnmountedRef.current || requestId != requestIdRef.current) return
      setError(true)
      setLoading(false)
    })
  }, [isUnmountedRef])

  /** 只停止试听声音，不碰主播放器 */
  const stopPreviewAudio = useCallback(async() => {
    previewTokenRef.current += 1
    previewingIdRef.current = ''
    setPreviewingId('')
    setPreviewLoadingId('')
    await stopPreview()
  }, [])

  /** 结束试听会话：reset 快照，需要时把主播放器恢复到试听前的状态 */
  const endPreview = useCallback((resumeMain: boolean) => {
    void stopPreviewAudio()
    const wasPlaying = previewWasPlayingRef.current
    previewWasPlayingRef.current = null
    if (resumeMain && mainPausedRef.current && wasPlaying && playerState.playMusicInfo.musicInfo) play()
    mainPausedRef.current = false
  }, [stopPreviewAudio])

  useImperativeHandle(ref, () => ({
    show(info) {
      infoRef.current = info
      setVisible(true)
      loadData(info)
    },
  }))

  // 试听播完 / 出错：结束本次试听并恢复主播放器
  useEffect(() => onPreviewPlayerEvent((event) => {
    if (!previewingIdRef.current) return
    if (event.type == 'error') toast(event.message ?? t('music_toggle__preview_failed'))
    endPreview(true)
  }), [endPreview, t])

  // 面板被卸载时兜底停掉试听，避免声音留在后台；
  // 若试听时暂停过主播放器，也要把它恢复，否则会一直停着
  useEffect(() => () => {
    previewTokenRef.current += 1
    void stopPreview()
    if (mainPausedRef.current && playerState.playMusicInfo.musicInfo) play()
    mainPausedRef.current = false
    previewWasPlayingRef.current = null
  }, [])

  const handleClose = () => {
    setVisible(false)
    endPreview(true)
  }

  /** 点击候选只做选中 + 临时试听：不改播放队列、不改「稍后播放」、不改播放器界面 */
  const handlePreview = useCallback((item: LX.Music.MusicInfoOnline) => {
    setSelected(item)
    if (!isPreviewPlayerSupported) return

    const token = ++previewTokenRef.current
    setPreviewLoadingId(item.id)
    if (previewWasPlayingRef.current == null) previewWasPlayingRef.current = playerState.isPlay

    void getMusicUrlInfo({ musicInfo: item, isRefresh: false, allowToggleSource: false }).then(async({ url }) => {
      if (token != previewTokenRef.current) return
      // 先让主播放器静音（暂停），避免和试听声音叠在一起
      if (previewWasPlayingRef.current && playerState.isPlay) {
        mainPausedRef.current = true
        await pause()
        if (token != previewTokenRef.current) return
      }
      previewingIdRef.current = item.id
      setPreviewingId(item.id)
      await playPreview(url)
    }).catch((err: unknown) => {
      if (token != previewTokenRef.current) return
      // 取链接失败时，上一首的试听可能还在放：先停掉，否则恢复主播放器会两路声音叠在一起
      void stopPreviewAudio()
      toast(err instanceof Error && err.message ? err.message : t('music_toggle__preview_failed'))
      // 试听没播起来：恢复被暂停的主播放器
      if (mainPausedRef.current && playerState.playMusicInfo.musicInfo) play()
      mainPausedRef.current = false
      previewWasPlayingRef.current = null
    }).finally(() => {
      if (token == previewTokenRef.current) setPreviewLoadingId('')
    })
  }, [stopPreviewAudio, t])

  const handleConfirm = async() => {
    if (!selected || !infoRef.current) return
    const info = infoRef.current
    // 正在换的就是当前播放的歌曲时，由换源流程自己接着播，不需要恢复原曲
    const isReplacingCurrent = playerState.playMusicInfo.listId == info.listId &&
      playerState.playMusicInfo.musicInfo?.id == info.musicInfo.id
    const shouldResume = !!onConfirm || !isReplacingCurrent
    await stopPreviewAudio()
    const isClose = onConfirm
      ? await onConfirm(selected)
      : await handleToggleSource(info.listId, info.musicInfo, selected)
    if (isClose) {
      previewWasPlayingRef.current = null
      if (shouldResume && mainPausedRef.current) play()
      mainPausedRef.current = false
      setVisible(false)
    } else {
      if (mainPausedRef.current && playerState.playMusicInfo.musicInfo) play()
      mainPausedRef.current = false
      previewWasPlayingRef.current = null
    }
  }

  const currentList = source ? lists[source] ?? [] : []
  const listMaxHeight = Math.min(360, Math.round(windowHeight * 0.4))

  const sourceChips = sources.length
    ? sourceList.map(item => {
      const active = item.action == source
      return (
        <Pressable
          key={item.action}
          onPress={() => {
            endPreview(true)
            setSource(item.action as LX.OnlineSource)
            setSelected(null)
          }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            height: 30,
            paddingHorizontal: 11,
            marginRight: spacing.sm,
            borderRadius: radius.pill,
            backgroundColor: active ? accent : colors.fill,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <View style={{
            width: 7,
            height: 7,
            borderRadius: radius.pill,
            backgroundColor: active ? colors.onAccent : getSourceColor(item.action),
          }} />
          <IOSText
            variant="footnote"
            weight={active ? '600' : '400'}
            color={active ? colors.onAccent : colors.label}
          >{item.label}</IOSText>
        </Pressable>
      )
    })
    : null

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={handleClose}
      title={t('toggle_source')}
      description={infoRef.current
        ? `${infoRef.current.musicInfo.name} · ${infoRef.current.musicInfo.singer}`
        : undefined}
    >
      {
        sources.length
          ? (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="always"
                  style={{ flexGrow: 0, marginBottom: spacing.md }}
                >
                  {sourceChips}
                </ScrollView>
                <ScrollView
                  style={{ maxHeight: listMaxHeight, flexGrow: 0 }}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="always"
                >
                  <View style={{
                    borderRadius: 12,
                    overflow: 'hidden',
                    // 面板本身是玻璃，列表不再铺不透明卡片底（否则会在玻璃里出现白块）
                    backgroundColor: colors.tertiaryFill,
                  }}>
                    {
                      currentList.map(item => {
                        const active = selected?.id == item.id
                        const isPreviewing = previewingId == item.id
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => { handlePreview(item) }}
                            style={({ pressed }) => ({
                              height: ROW_HEIGHT,
                              flexDirection: 'row',
                              alignItems: 'center',
                              paddingHorizontal: spacing.md,
                              backgroundColor: active
                                ? withAlpha(accent, 0.1)
                                : pressed
                                  ? colors.tertiaryFill
                                  : 'transparent',
                            })}
                          >
                            <Image
                              url={item.meta.picUrl}
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 8,
                                backgroundColor: colors.tertiaryFill,
                              }}
                            />
                            <View style={{ flex: 1, marginLeft: spacing.md, marginRight: spacing.sm }}>
                              <IOSText
                                variant="subheadline"
                                weight={active ? '600' : '400'}
                                color={active ? accent : colors.label}
                                numberOfLines={1}
                              >{item.name}</IOSText>
                              <IOSText variant="caption1" color={colors.secondaryLabel} numberOfLines={1} style={{ marginTop: 3 }}>
                                {item.singer}
                                {item.meta.albumName ? ` · ${item.meta.albumName}` : ''}
                              </IOSText>
                            </View>
                            {
                              isPreviewing
                                ? <IOSIcon name="volume-medium" size={16} color={accent} />
                                : previewLoadingId == item.id
                                  ? <IOSText variant="caption1" color={accent}>{t('music_toggle__preview_loading')}</IOSText>
                                  : <IOSText variant="caption1" color={colors.secondaryLabel}>{item.interval}</IOSText>
                            }
                          </Pressable>
                        )
                      })
                    }
                  </View>
                </ScrollView>
                <IOSText
                  variant="caption1"
                  color={colors.secondaryLabel}
                  align="center"
                  style={{ marginTop: spacing.sm }}
                >{sourceLabel} · {currentList.length} · {t('music_toggle__preview_tip')}</IOSText>
              </>
            )
          : (
              <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
                {
                  loading
                    ? <IOSText variant="subheadline" color={colors.secondaryLabel}>{t('list_loading')}</IOSText>
                    : error
                      ? (
                          <Pressable onPress={() => { if (infoRef.current) loadData(infoRef.current) }}>
                            <IOSText variant="subheadline" color={colors.secondaryLabel}>{t('list_error')}</IOSText>
                          </Pressable>
                        )
                      : <IOSText variant="subheadline" color={colors.secondaryLabel}>{t('no_item')}</IOSText>
                }
              </View>
            )
      }
      <Pressable
        onPress={() => { void handleConfirm() }}
        disabled={!selected || !!previewLoadingId}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 50,
          borderRadius: radius.control,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent,
          marginTop: spacing.lg,
          opacity: !selected || !!previewLoadingId ? 0.4 : pressed ? 0.85 : 1,
        })}
      >
        <IOSText variant="headline" color={colors.onAccent}>{t('music_toggle__confirm')}</IOSText>
      </Pressable>
    </IOSBottomSheet>
  )
})
