import { memo } from 'react'
import { Pressable, View } from 'react-native'

import StatusBar from '@/components/common/StatusBar'
import IOSIcon from '@/components/ios/Icon'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import commonState from '@/store/common/state'
import { pop } from '@/navigation'
import { useIOSDismissPan } from '@/navigation/iosGestures'

/** 头部高度（pt），Pic 用它计算封面尺寸 */
export const HEADER_HEIGHT = 32

const BUTTON_SIZE = 32

/**
 * iOS 播放页头部（原型 .player .bar）：
 * 左侧收起按钮、中间歌曲名/歌手、右侧「更多」下拉（定时退出 / 音效 / 播放器设置）。
 * 同时保留在头部或封面上向下滑动、右滑返回的收起方式。
 */
export default memo(() => {
  const t = useI18n()
  const panDismiss = useIOSDismissPan(commonState.componentIds.playDetail)
  const handleClose = () => {
    void pop(commonState.componentIds.playDetail!)
  }
  const insets = useSafeAreaInsets()
  const { colors, accent, spacing } = useIOSTheme()
  return (
    <View
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}
      style={{ paddingTop: insets.top }}
      {...panDismiss.panHandlers}
    >
      <StatusBar />
      <View style={{
        height: HEADER_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
      }}>
        {/* 收起按钮（同时保留下拉 / 右滑手势） */}
        <Pressable
          onPress={handleClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
          style={({ pressed }) => ({
            width: BUTTON_SIZE,
            height: BUTTON_SIZE,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <IOSIcon
            name="chevron-right"
            size={20}
            color={accent}
            style={{ transform: [{ rotate: '90deg' }] }}
          />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{
            width: 44,
            height: 5,
            borderRadius: 3,
            backgroundColor: colors.tertiaryLabel,
            opacity: 0.5,
          }} />
        </View>
      </View>
    </View>
  )
})
