import { memo, useMemo, useRef, useState } from 'react'
import { type View as ViewType } from 'react-native'

import TimeoutExitEditModal, { type TimeoutExitEditModalType, useTimeInfo } from '@/components/TimeoutExitEditModal'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import IOSPopover, { type IOSPopoverItem } from '@/components/ios/Popover'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import SettingPopup, { type SettingPopupType } from '../../../components/SettingPopup'
import SoundEffectPopup, { type SoundEffectPopupType } from '../../../components/SoundEffectPopup'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import { usePlayInfo, usePlayMusicInfo } from '@/store/player/hook'
import { useSetting } from '@/store/setting/hook'
import { isSoundEffectActive } from '@/plugins/player/soundEffect'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { handleDislikeMusic, handleShowMusicSourceDetail, handleShare } from '@/components/OnlineList/listAction'
import GlassIconButton from './GlassIconButton'
import { PlayerDots } from './PlayerIcons'

/**
 * 播放页「更多」：单曲操作（稍后播放 / 添加到 / 换源 / 分享 / 详情 / 不喜欢）
 * + 播放器操作（定时退出 / 音效 / 播放器设置），位于底部歌曲信息右侧。
 */
export default memo(() => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const setting = useSetting()
  const timeInfo = useTimeInfo()
  const playMusicInfo = usePlayMusicInfo()
  const playInfo = usePlayInfo()
  const popupRef = useRef<SettingPopupType>(null)
  const soundEffectPopupRef = useRef<SoundEffectPopupType>(null)
  const timeoutModalRef = useRef<TimeoutExitEditModalType>(null)
  const addModalRef = useRef<MusicAddModalType>(null)
  const toggleSourceRef = useRef<MusicToggleModalType>(null)
  const [menuVisible, setMenuVisible] = useState(false)
  const anchorRef = useRef<ViewType>(null)

  // 下载条目也取出其中的在线歌曲信息，单曲菜单统一按在线歌曲处理
  const musicInfo = useMemo(() => {
    const song = playMusicInfo.musicInfo
    if (!song) return null
    return 'metadata' in song ? song.metadata.musicInfo : song
  }, [playMusicInfo.musicInfo])
  const isOnline = !!musicInfo && musicInfo.source != 'local'
  const listId = playInfo.playerListId ?? ''

  const items = useMemo<IOSPopoverItem[]>(() => {
    const menu: IOSPopoverItem[] = [
      { key: 'playLater', label: t('play_later'), icon: 'music_time' },
      { key: 'add', label: t('add_to'), icon: 'add-music' },
    ]
    if (isOnline && listId) menu.push({ key: 'toggleSource', label: t('toggle_source'), icon: 'list-loop' })
    if (isOnline) {
      menu.push(
        { key: 'share', label: t('copy_name'), icon: 'share' },
        { key: 'detail', label: t('music_source_detail'), icon: 'album' },
        { key: 'dislike', label: t('dislike'), icon: 'remove', dividerBefore: true },
      )
    }
    menu.push(
      {
        key: 'timeout',
        label: timeInfo.active ? t('timeout_exit_btn_update') : t('timeout_exit_tip_off'),
        selected: timeInfo.active,
        icon: 'music_time',
        dividerBefore: true,
      },
      { key: 'soundEffect', label: t('setting_play_sound_effect'), selected: isSoundEffectActive(setting), icon: 'slider' },
      { key: 'setting', label: t('play_detail_setting_title'), icon: 'setting' },
    )
    return menu
  }, [isOnline, listId, setting, t, timeInfo.active])

  const handleSelect = (key: string) => {
    setMenuVisible(false)
    // 等 Popover 的关闭动画（160ms）完全结束再打开二级弹层，
    // 否则 iOS 上旧 Modal 退场时会把新 Modal 一起带走
    setTimeout(() => {
      switch (key) {
        case 'playLater':
          if (musicInfo) addTempPlayList([{ listId: '', musicInfo }])
          break
        case 'add':
          if (musicInfo) addModalRef.current?.show({ musicInfo, listId: '', isMove: false })
          break
        case 'toggleSource':
          if (musicInfo && isOnline && listId) {
            toggleSourceRef.current?.show({ musicInfo: musicInfo as LX.Music.MusicInfoOnline, listId })
          }
          break
        case 'share':
          if (musicInfo && isOnline) handleShare(musicInfo as LX.Music.MusicInfoOnline)
          break
        case 'detail':
          if (musicInfo && isOnline) void handleShowMusicSourceDetail(musicInfo as LX.Music.MusicInfoOnline)
          break
        case 'dislike':
          if (musicInfo && isOnline) void handleDislikeMusic(musicInfo as LX.Music.MusicInfoOnline)
          break
        case 'timeout':
          timeoutModalRef.current?.show()
          break
        case 'soundEffect':
          soundEffectPopupRef.current?.show()
          break
        case 'setting':
          popupRef.current?.show()
          break
      }
    }, 200)
  }

  return (
    <>
      <GlassIconButton ref={anchorRef} onPress={() => { setMenuVisible(true) }} label={t('play_detail_setting_title')}>
        <PlayerDots size={22} color={colors.label} />
      </GlassIconButton>
      <IOSPopover
        visible={menuVisible}
        anchorRef={anchorRef}
        items={items}
        variant="context"
        minWidth={230}
        preferUp
        onClose={() => { setMenuVisible(false) }}
        onSelect={handleSelect}
      />
      <MusicAddModal ref={addModalRef} />
      <MusicToggleModal ref={toggleSourceRef} />
      <SoundEffectPopup ref={soundEffectPopupRef} layoutMode="stacked" />
      <SettingPopup ref={popupRef} direction="vertical" />
      <TimeoutExitEditModal ref={timeoutModalRef} timeInfo={timeInfo} />
    </>
  )
})
