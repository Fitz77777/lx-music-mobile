import { memo, useMemo, useRef, useState } from 'react'
import { Pressable, type View as ViewType } from 'react-native'

import TimeoutExitEditModal, { type TimeoutExitEditModalType, useTimeInfo } from '@/components/TimeoutExitEditModal'
import IOSIcon from '@/components/ios/Icon'
import IOSPopover from '@/components/ios/Popover'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import SettingPopup, { type SettingPopupType } from '../../../components/SettingPopup'
import SoundEffectPopup, { type SoundEffectPopupType } from '../../../components/SoundEffectPopup'
import { useSetting } from '@/store/setting/hook'
import { isSoundEffectActive } from '@/plugins/player/soundEffect'

const BUTTON_SIZE = 40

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
    },
    {
      key: 'soundEffect',
      label: t('setting_play_sound_effect'),
      selected: isSoundEffectActive(setting),
    },
    { key: 'setting', label: t('play_detail_setting_title') },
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
      <Pressable
        ref={anchorRef}
        onPress={() => { setMenuVisible(true) }}
        hitSlop={6}
        accessibilityRole="button"
        style={({ pressed }) => ({
          width: BUTTON_SIZE,
          height: BUTTON_SIZE,
          borderRadius: BUTTON_SIZE / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.glass,
          borderWidth: 1,
          borderColor: colors.glassBorder,
          opacity: pressed ? 0.75 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        })}
      >
        <IOSIcon name="dots-vertical" size={20} color={colors.secondaryLabel} />
      </Pressable>
      <IOSPopover
        visible={menuVisible}
        anchorRef={anchorRef}
        items={items}
        onClose={() => { setMenuVisible(false) }}
        onSelect={handleSelect}
      />
      <SoundEffectPopup ref={soundEffectPopupRef} layoutMode="stacked" />
      <SettingPopup ref={popupRef} direction="vertical" />
      <TimeoutExitEditModal ref={timeoutModalRef} timeInfo={timeInfo} />
    </>
  )
})
