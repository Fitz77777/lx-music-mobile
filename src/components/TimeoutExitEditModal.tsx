import { forwardRef, useEffect, useImperativeHandle, useState } from 'react'
import { Pressable, View } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSSwitch from '@/components/ios/Switch'
import IOSText from '@/components/ios/Text'
import IOSWheelPicker from '@/components/ios/WheelPicker'
import { toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import {
  cancelTimeoutExit,
  getTimeoutExitTime,
  onTimeUpdate,
  startTimeoutExit,
  stopTimeoutExit,
  useTimeoutExitTimeInfo,
} from '@/core/player/timeoutExit'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import settingState from '@/store/setting/state'

const MAX_MIN = 1440
const DEFAULT_MIN = 30
const HOURS = Array.from({ length: 25 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))

const formatTime = (time: number) => {
  let h = Math.trunc(time / 3600)
  let hStr = h ? h.toString() + ':' : ''
  time = time % 3600
  const m = Math.trunc(time / 60).toString().padStart(2, '0')
  const s = Math.trunc(time % 60).toString().padStart(2, '0')
  return `${hStr}${m}:${s}`
}

const Status = () => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const info = useTimeoutExitTimeInfo()
  const statusText = info.time < 0
    ? t('timeout_exit_status_off')
    : t('timeout_exit_tip_on', { time: formatTime(info.time) })
  return (
    <>
      <IOSText variant="headline" style={{ marginTop: 3 }}>{statusText}</IOSText>
      {info.isPlayedStop
        ? (
            <IOSText variant="footnote" color={colors.secondaryLabel} style={{ marginTop: 2 }}>
              {t('timeout_exit_btn_wait_tip')}
            </IOSText>
          )
        : null}
    </>
  )
}

export const useTimeInfo = () => {
  const [exitTimeInfo, setExitTimeInfo] = useState<{
    cancelText: string
    confirmText: string
    isPlayedStop: boolean
    active: boolean
    mode: 'off' | 'timer'
  }>({
    cancelText: '',
    confirmText: '',
    isPlayedStop: false,
    active: false,
    mode: 'off' as const,
  })
  const t = useI18n()

  useEffect(() => {
    let active: boolean | null = null
    const remove = onTimeUpdate(({ time, isPlayedStop, mode, active: isActive }) => {
      if (!isActive) {
        if (active) {
          setExitTimeInfo({
            cancelText: '',
            confirmText: '',
            isPlayedStop,
            active: false,
            mode,
          })
          active = false
        }
      } else {
        const cancelText = isPlayedStop
          ? t('timeout_exit_btn_wait_cancel')
          : mode == 'timer'
            ? t('timeout_exit_btn_cancel')
            : ''
        const confirmText = mode == 'timer' ? t('timeout_exit_btn_update') : ''
        setExitTimeInfo({
          cancelText,
          confirmText,
          isPlayedStop,
          active: true,
          mode,
        })
        active = true
      }
    })

    return () => {
      remove()
    }
  }, [t])

  return exitTimeInfo
}

export interface TimeoutExitEditModalType {
  show: () => void
}

interface TimeoutExitEditModalProps {
  timeInfo: ReturnType<typeof useTimeInfo>
}

/**
 * 定时关闭浮层：小时 + 分钟双滚轮，配合当前状态与「播放完再停」开关。
 * 替代原来只能输入分钟数的居中弹窗。
 */
export default forwardRef<TimeoutExitEditModalType, TimeoutExitEditModalProps>(({ timeInfo }, ref) => {
  const t = useI18n()
  const { colors, accent, spacing, radius } = useIOSTheme()
  const [visible, setVisible] = useState(false)
  const [hours, setHours] = useState(0)
  const [minutes, setMinutes] = useState(DEFAULT_MIN)
  const timeoutExitPlayed = useSettingValue('player.timeoutExitPlayed')

  useImperativeHandle(ref, () => ({
    show() {
      const saved = parseInt(settingState.setting['player.timeoutExit'] ?? '')
      const total = Number.isFinite(saved) && saved > 0 ? Math.min(saved, MAX_MIN) : DEFAULT_MIN
      setHours(Math.floor(total / 60))
      setMinutes(total % 60)
      setVisible(true)
    },
  }))

  const handleClose = () => { setVisible(false) }

  const handleCancel = () => {
    if (timeInfo.isPlayedStop) {
      cancelTimeoutExit()
    } else if (timeInfo.active) {
      stopTimeoutExit()
      toast(t('timeout_exit_tip_cancel'))
    }
    handleClose()
  }

  const handleConfirm = () => {
    const total = hours * 60 + minutes
    if (total <= 0) return
    if (total > MAX_MIN) {
      toast(t('timeout_exit_tip_max', { num: MAX_MIN }))
      return
    }
    cancelTimeoutExit()
    startTimeoutExit(total * 60)
    toast(t('timeout_exit_tip_on', { time: formatTime(getTimeoutExitTime()) }))
    updateSetting({ 'player.timeoutExit': String(total) })
    handleClose()
  }

  const cancelText = timeInfo.isPlayedStop
    ? t('timeout_exit_btn_wait_cancel')
    : timeInfo.active
      ? t('timeout_exit_btn_cancel')
      : t('cancel')
  const confirmText = timeInfo.active ? t('timeout_exit_btn_update') : t('confirm')
  const total = hours * 60 + minutes

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={handleClose}
      title={t('timeout_exit_page_title')}
    >
      <View style={{
        borderRadius: 14,
        backgroundColor: colors.secondaryBackground,
        paddingHorizontal: 14,
        paddingVertical: 12,
      }}>
        <IOSText variant="caption1" color={colors.secondaryLabel}>{t('timeout_exit_section_countdown')}</IOSText>
        <Status />
      </View>

      <IOSText
        variant="footnote"
        color={colors.secondaryLabel}
        style={{ marginTop: spacing.lg, marginBottom: spacing.sm, marginLeft: 4, fontSize: 13 }}
      >{t('timeout_exit_section_select')}</IOSText>

      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 2,
      }}>
        <IOSWheelPicker
          values={HOURS}
          index={hours}
          onChange={value => {
            setHours(value)
            // 24 小时是上限，分钟只能是 0
            if (value >= 24) setMinutes(0)
          }}
        />
        <IOSText variant="body" color={colors.secondaryLabel} style={{ marginHorizontal: 6 }}>{t('timeout_exit_hour')}</IOSText>
        <IOSWheelPicker
          values={MINUTES}
          index={hours >= 24 ? 0 : minutes}
          onChange={value => { setMinutes(hours >= 24 ? 0 : value) }}
        />
        <IOSText variant="body" color={colors.secondaryLabel} style={{ marginLeft: 6 }}>{t('timeout_exit_min')}</IOSText>
      </View>

      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        paddingHorizontal: 2,
      }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <IOSText variant="body">{t('timeout_exit_label_isPlayed')}</IOSText>
          <IOSText variant="footnote" color={colors.secondaryLabel} style={{ marginTop: 2 }}>
            {t('timeout_exit_label_isPlayed_desc')}
          </IOSText>
        </View>
        <IOSSwitch
          value={timeoutExitPlayed}
          onValueChange={value => { updateSetting({ 'player.timeoutExitPlayed': value }) }}
        />
      </View>

      <Pressable
        onPress={handleConfirm}
        disabled={total <= 0}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 50,
          borderRadius: radius.control,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent,
          marginTop: spacing.lg,
          opacity: total <= 0 ? 0.4 : pressed ? 0.85 : 1,
        })}
      >
        <IOSText variant="headline" color={colors.onAccent}>{confirmText}</IOSText>
      </Pressable>
      <Pressable
        onPress={handleCancel}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: spacing.xs,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <IOSText color={accent}>{cancelText}</IOSText>
      </Pressable>
    </IOSBottomSheet>
  )
})
