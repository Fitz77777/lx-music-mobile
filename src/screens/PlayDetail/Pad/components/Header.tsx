import { memo } from 'react'
import { Platform, Pressable, View } from 'react-native'

import StatusBar from '@/components/common/StatusBar'
import GlassSurface from '@/components/ios/Glass'
import IOSIcon from '@/components/ios/Icon'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useStatusbarHeight } from '@/store/common/hook'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { closeOverlay } from '@/navigation/overlayTransition'
import commonState from '@/store/common/state'

/** 头部高度（pt） */
const HEADER_HEIGHT = 54

const CLOSE_SIZE = 36

/**
 * 播放页头部（原型 .pv-top）：左侧玻璃圆形的收起按钮。
 * 单曲/播放器的更多操作统一放到封面下方的操作行，头部不再放菜单按钮或标签。
 */
export default memo(() => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const handleClose = () => {
    closeOverlay(commonState.componentIds.playDetail!)
  }
  // 全屏播放页会盖住状态栏：iOS 用实测安全区，Android 再兜底一次状态栏高度
  const insets = useSafeAreaInsets()
  const statusBarHeight = useStatusbarHeight()
  const statusBarPadding = Platform.OS == 'android'
    ? Math.max(insets.top, statusBarHeight)
    : insets.top

  return (
    <View nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header} style={{ paddingTop: statusBarPadding }}>
      <StatusBar />
      <View style={{
        height: HEADER_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 22,
      }}>
        {/* 收起按钮（同时保留下拉 / 右滑手势） */}
        <Pressable
          onPress={handleClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
          style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
        >
          <GlassSurface
            glass
            androidBlur
            nativeGlass
            intensity="regular"
            radius={CLOSE_SIZE / 2}
            shadow="chip"
            style={{ width: CLOSE_SIZE, height: CLOSE_SIZE }}
            contentStyle={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <IOSIcon name="chevron-down" size={17} color={colors.label} strokeWidth={2.2} />
          </GlassSurface>
        </Pressable>
      </View>
    </View>
  )
})
