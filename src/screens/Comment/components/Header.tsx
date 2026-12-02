import { memo } from 'react'
import { Pressable, Platform, View } from 'react-native'
import { Navigation } from 'react-native-navigation'

import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import StatusBar from '@/components/common/StatusBar'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { getIOSStatusBarHeight } from '@/theme/ios/insets'
import { useI18n } from '@/lang'

/** iOS 26 评论页头部：返回按钮 + 居中标题 + 评论数 */
export default memo(({ componentId, count }: {
  componentId: string
  count?: number
}) => {
  const t = useI18n()
  const { colors, spacing, hairline } = useIOSTheme()
  const topInset = Platform.OS == 'android' ? getIOSStatusBarHeight() : 0

  const handleBack = () => {
    void Navigation.pop(componentId)
  }

  return (
    <View style={{ paddingTop: topInset }}>
      <StatusBar />
      <View style={{
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        borderBottomWidth: hairline,
        borderBottomColor: colors.rowSeparator,
      }}>
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          style={({ pressed }) => ({
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? colors.press : colors.glassThin,
            borderWidth: 1,
            borderColor: colors.glassBorder,
          })}
        >
          <IOSIcon name="chevron-left" size={19} color={colors.label} />
        </Pressable>
        <IOSText size={17} weight="600" align="center" numberOfLines={1} style={{ flex: 1 }}>
          {t('comment')}
        </IOSText>
        <IOSText size={12} color={colors.tertiaryLabel} numberOfLines={1} style={{ width: 50, textAlign: 'right' }}>
          {count ? count.toLocaleString('en-US') : ''}
        </IOSText>
      </View>
    </View>
  )
})
