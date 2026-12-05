import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSText from '@/components/ios/Text'
import { createUserList, updateUserList } from '@/core/list'
import { confirmDialog } from '@/utils/tools'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import listState from '@/store/list/state'

export interface ListNameEditType {
  showCreate: (position: number) => void
  show: (listInfo: LX.List.UserListInfo) => void
}
const initSelectInfo = {}

/**
 * iOS 26 新建 / 重命名歌单浮层：与「打开歌单」同款底部面板。
 * 输入框圆角浅底 + 强调色主按钮 + 取消文字链接，弹出时自动聚焦输入框。
 */
export default forwardRef<ListNameEditType, {}>((props, ref) => {
  const t = useI18n()
  const { colors, accent, spacing, radius, typography } = useIOSTheme()
  const inputRef = useRef<TextInput>(null)
  const [visible, setVisible] = useState(false)
  const [text, setText] = useState('')
  const [isRename, setIsRename] = useState(false)
  const positionRef = useRef(0)
  const selectedListInfo = useRef<LX.List.UserListInfo>(initSelectInfo as LX.List.UserListInfo)

  const focusInput = () => {
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
  }

  const handleShow = (rename: boolean, name: string) => {
    setIsRename(rename)
    setText(name)
    setVisible(true)
    focusInput()
  }

  useImperativeHandle(ref, () => ({
    showCreate(position) {
      positionRef.current = position
      handleShow(false, '')
    },
    show(listInfo) {
      selectedListInfo.current = listInfo
      handleShow(true, listInfo.name ?? '')
    },
  }))

  const handleClose = () => {
    inputRef.current?.blur()
    setVisible(false)
  }

  const handleConfirm = () => {
    let name = text.trim()
    if (!name.length) return
    if (name.length > 100) name = name.substring(0, 100)
    handleClose()
    if (isRename) {
      void updateUserList([{ ...selectedListInfo.current, name }])
      return
    }
    void (listState.userList.some(l => l.name == name) ? confirmDialog({
      message: t('list_duplicate_tip'),
    }) : Promise.resolve(true)).then(confirmed => {
      if (!confirmed) return
      const now = Date.now()
      void createUserList(positionRef.current, [{ id: `userlist_${now}`, name, locationUpdateTime: now }])
    })
  }

  const canSubmit = text.trim().length > 0

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={handleClose}
      onShow={focusInput}
      title={isRename ? t('list_rename_title') : t('list_create')}
    >
      <View style={{
        height: 46,
        borderRadius: radius.card,
        backgroundColor: colors.fill,
        paddingHorizontal: 14,
        justifyContent: 'center',
      }}>
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={setText}
          placeholder={t('list_create_input_placeholder')}
          placeholderTextColor={colors.placeholderText}
          returnKeyType="done"
          onSubmitEditing={handleConfirm}
          maxLength={100}
          style={{
            padding: 0,
            fontSize: typography.subheadline.fontSize,
            color: colors.label,
          }}
        />
      </View>
      <Pressable
        onPress={handleConfirm}
        disabled={!canSubmit}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 50,
          borderRadius: radius.control,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent,
          marginTop: spacing.md,
          opacity: !canSubmit ? 0.4 : pressed ? 0.85 : 1,
        })}
      >
        <IOSText variant="headline" color={colors.onAccent}>{t('done')}</IOSText>
      </Pressable>
      <Pressable
        onPress={handleClose}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: spacing.xs,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <IOSText color={accent}>{t('cancel')}</IOSText>
      </Pressable>
    </IOSBottomSheet>
  )
})
