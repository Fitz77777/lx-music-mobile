import { memo } from 'react'
import { Pressable, View } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import StatusBar from '@/components/common/StatusBar'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useI18n } from '@/lang'
import { closeOverlay } from '@/navigation/overlayTransition'

/** iOS 26 评论页头部（原型 .cm-top）：返回 + 居中标题 + 评论数 */
export default memo(({ componentId, count }: {
  componentId: string
  count?: number
}) => {
  const t = useI18n()
  const { colors, hairline } = useIOSTheme()
  const insets = useSafeAreaInsets()

  const handleBack = () => {
    closeOverlay(componentId)
  }

  return (
    <View style={{ paddingTop: insets.top }}>
      <StatusBar />
      <View style={{
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        borderBottomWidth: hairline,
        borderBottomColor: colors.rowSeparator,
      }}>
        <View style={{ width: 52 }}>
          <Pressable
            onPress={handleBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            style={({ pressed }) => ({
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.9 : 1 }],
            })}
          >
            <IOSIcon name="chevron-left" size={20} color={colors.label} />
          </Pressable>
        </View>
        <IOSText size={17} weight="600" align="center" numberOfLines={1} style={{ flex: 1, letterSpacing: -0.2 }}>
          {t('comment')}
        </IOSText>
        <IOSText
          size={12}
          color={colors.tertiaryLabel}
          numberOfLines={1}
          style={{ width: 52, textAlign: 'right', paddingRight: 8 }}
        >
          {count ? count.toLocaleString('en-US') : ''}
        </IOSText>
      </View>
    </View>
  )
})
