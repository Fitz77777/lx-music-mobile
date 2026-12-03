import { memo, useMemo, useRef, useState } from 'react'
import { type View as ViewType } from 'react-native'

import TimeoutExitEditModal, { type TimeoutExitEditModalType, useTimeInfo } from '@/components/TimeoutExitEditModal'
import IOSPopover from '@/components/ios/Popover'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import SettingPopup, { type SettingPopupType } from '../../../components/SettingPopup'
import SoundEffectPopup, { type SoundEffectPopupType } from '../../../components/SoundEffectPopup'
import { useSetting } from '@/store/setting/hook'
import { isSoundEffectActive } from '@/plugins/player/soundEffect'
import GlassIconButton from './GlassIconButton'
import { PlayerDots } from './PlayerIcons'

/** 播放页「更多」：定时退出 / 音效 / 播放器设置，位于底部歌曲信息右侧（原型 .pc-top）。 */
export default memo(() => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const setting = useSetting()
  const timeInfo = useTimeInfo()
  const popupRef = useRef<SettingPopupType>(null)
  const soundEffectPopupRef = useRef<SoundEffectPopupType>(null)
  const timeoutModalRef = useRef<TimeoutExitEditModalType>(null)
  const [menuVisible, setMenuVisible] = useState(false)
  const anchorRef = useRef<ViewType>(null)

  const items = useMemo(() => [
    {
      key: 'timeout',
      label: timeInfo.active ? t('timeout_exit_btn_update') : t('timeout_exit_tip_off'),
      selected: timeInfo.active,
      icon: 'music_time',
    },
    {
      key: 'soundEffect',
      label: t('setting_play_sound_effect'),
      selected: isSoundEffectActive(setting),
      icon: 'slider',
    },
    { key: 'setting', label: t('play_detail_setting_title'), icon: 'setting' },
  ], [setting, t, timeInfo.active])

  const handleSelect = (key: string) => {
    setMenuVisible(false)
    setTimeout(() => {
      switch (key) {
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
    }, 140)
  }

  return (
    <>
      <GlassIconButton ref={anchorRef} onPress={() => { setMenuVisible(true) }} label={t('play_detail_setting_title')}>
        <PlayerDots size={19} color={colors.label} />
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
      <SoundEffectPopup ref={soundEffectPopupRef} layoutMode="stacked" />
      <SettingPopup ref={popupRef} direction="vertical" />
      <TimeoutExitEditModal ref={timeoutModalRef} timeInfo={timeInfo} />
    </>
  )
})
