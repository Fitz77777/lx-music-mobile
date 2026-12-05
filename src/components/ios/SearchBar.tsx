import { forwardRef, useImperativeHandle, useRef, type ReactNode } from 'react'
import { Platform, Pressable, TextInput, View, type StyleProp, type ViewStyle } from 'react-native'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSIcon from './Icon'

export interface SearchBarType {
  focus: () => void
  blur: () => void
  clear: () => void
}

export interface SearchBarProps {
  value: string
  onChangeText: (text: string) => void
  placeholder?: string
  onSubmit?: (text: string) => void
  onFocus?: () => void
  onBlur?: () => void
  autoFocus?: boolean
  editable?: boolean
  style?: StyleProp<ViewStyle>
  /** 输入框内部右侧的自定义控件（音源切换） */
  rightAccessory?: ReactNode
  /** 右侧控件占用的宽度（pt），用于给输入文字留空间 */
  rightAccessoryWidth?: number
}

/** iOS 搜索框（UISearchBar 风格），带原生清除按钮 */
export default forwardRef<SearchBarType, SearchBarProps>(({
  value,
  onChangeText,
  placeholder,
  onSubmit,
  onFocus,
  onBlur,
  autoFocus = false,
  editable = true,
  style,
  rightAccessory,
  rightAccessoryWidth = 0,
}, ref) => {
  const t = useI18n()
  const { colors, radius, typography, hairline } = useIOSTheme()
  const inputRef = useRef<TextInput>(null)

  useImperativeHandle(ref, () => ({
    focus() {
      inputRef.current?.focus()
    },
    blur() {
      inputRef.current?.blur()
    },
    clear() {
      onChangeText('')
    },
  }), [onChangeText])

  const handleFocus = () => {
    onFocus?.()
  }
  const handleBlur = () => {
    onBlur?.()
  }

  // 带右侧控件时统一自己画清除按钮，避免 iOS 原生清除按钮和音源标签重叠。
  // 右侧控件固定占满预留宽度，清除按钮再紧贴它的左边缘，不会出现忽大忽小的空隙。
  const accessorySpace = rightAccessory ? rightAccessoryWidth + 4 : 0
  const showClear = editable && !!value && (Platform.OS == 'android' || !!rightAccessory)
  const clearSpace = showClear ? 24 : 0
  const handleClear = () => {
    onChangeText('')
  }

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 11, zIndex: 1 }}>
          <IOSIcon name="search-2" size={17} color={colors.secondaryLabel} />
        </View>
        <TextInput
          ref={inputRef}
          value={value}
          editable={editable}
          autoFocus={autoFocus}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode={rightAccessory ? 'never' : 'while-editing'}
          returnKeyType="search"
          placeholder={placeholder ?? t('search_input_placeholder')}
          placeholderTextColor={colors.placeholderText}
          onChangeText={onChangeText}
          onSubmitEditing={() => { onSubmit?.(value) }}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={{
            height: 38,
            borderRadius: radius.control,
            paddingLeft: 35,
            paddingRight: 11 + accessorySpace + clearSpace,
            paddingVertical: 0,
            borderWidth: hairline,
            borderColor: colors.rowSeparator,
            backgroundColor: 'transparent',
            fontSize: typography.callout.fontSize,
            color: colors.label,
          }}
        />
        {
          rightAccessory
            ? (
                <View style={{
                  position: 'absolute',
                  right: 6,
                  top: 0,
                  bottom: 0,
                  width: rightAccessoryWidth,
                  justifyContent: 'center',
                }}>
                  {rightAccessory}
                </View>
              )
            : null
        }
        {
          showClear
            ? (
                <Pressable
                  onPress={handleClear}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('close')}
                  style={{
                    position: 'absolute',
                    right: 6 + accessorySpace,
                    top: 0,
                    bottom: 0,
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                  }}
                >
                  <IOSIcon name="close" size={14} color={colors.secondaryLabel} />
                </Pressable>
              )
            : null
        }
      </View>
    </View>
  )
})
