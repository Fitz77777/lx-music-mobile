import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { TextInput } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSButton from '@/components/ios/Button'
import IOSText from '@/components/ios/Text'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo
  selectedList: LX.Music.MusicInfo[]
  index: number
  listId: string
  single: boolean
}

interface MusicPositionModalProps {
  onUpdatePosition: (info: SelectInfo, position: number) => void
}

export interface MusicPositionModalType {
  show: (listInfo: SelectInfo) => void
}

/**
 * 调整歌曲位置浮层（原型 .sheet）。
 * 与换源面板同一套版式：玻璃底部面板 + 标题/说明 + 输入 + 主按钮，
 * 标题栏右侧的「取消」负责关闭，面板内不再单独放取消按钮。
 */
export default forwardRef<MusicPositionModalType, MusicPositionModalProps>(({ onUpdatePosition }, ref) => {
  const t = useI18n()
  const { colors, accent, spacing } = useIOSTheme()
  const [visible, setVisible] = useState(false)
  const [text, setText] = useState('')
  const [desc, setDesc] = useState('')
  const infoRef = useRef<SelectInfo | null>(null)
  const inputRef = useRef<TextInput>(null)

  useImperativeHandle(ref, () => ({
    show(info) {
      infoRef.current = info
      setText(String(info.index + 1))
      setDesc(info.selectedList.length
        ? t('change_position_music_multi_title', { num: info.selectedList.length })
        : t('change_position_music_title', { name: info.musicInfo.name }))
      setVisible(true)
    },
  }))

  const handleClose = () => { setVisible(false) }

  const num = parseInt(text, 10)
  const valid = Number.isFinite(num) && num > 0

  const handleConfirm = () => {
    if (!valid || !infoRef.current) return
    setVisible(false)
    onUpdatePosition(infoRef.current, num - 1)
  }

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={handleClose}
      title={t('change_position')}
      description={desc || undefined}
      onShow={() => {
        // 面板动画与键盘同时出现，稍等一帧再聚焦，避免输入框被 Modal 抢走焦点
        setTimeout(() => { inputRef.current?.focus() }, 150)
      }}
    >
      <TextInput
        ref={inputRef}
        value={text}
        onChangeText={value => { setText(value.replace(/\D/g, '')) }}
        keyboardType="number-pad"
        returnKeyType="done"
        onSubmitEditing={handleConfirm}
        selectionColor={accent}
        placeholderTextColor={colors.placeholderText}
        style={{
          height: 46,
          marginTop: spacing.md,
          borderRadius: 12,
          paddingHorizontal: 14,
          backgroundColor: colors.fill,
          color: colors.label,
          fontSize: 17,
        }}
      />
      <IOSText
        variant="footnote"
        color={colors.secondaryLabel}
        style={{ marginTop: spacing.sm, marginLeft: 4 }}
      >{t('change_position_tip')}</IOSText>

      <IOSButton
        variant="filled"
        title={t('confirm')}
        onPress={handleConfirm}
        disabled={!valid}
        style={{ alignSelf: 'stretch', marginTop: spacing.lg }}
      />
    </IOSBottomSheet>
  )
})
