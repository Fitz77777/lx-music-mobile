import { Platform, View } from 'react-native'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import IOSToast from './ios/Toast'
import IOSBackdrop from './ios/Backdrop'
import SizeView from './SizeView'

interface Props {
  children: React.ReactNode
  /** 推入页自管安全区时关闭外层 SafeAreaView，避免顶部/底部重复留白 */
  safeArea?: boolean
}

/**
 * iOS 页面容器：分组灰背景，不渲染主题背景图。
 * 整屏（含上下安全区）使用同一个背景色，避免播放页/详情页出现上下色带。
 */
export default ({ children, safeArea = true }: Props) => {
  const { colors } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const background = colors.solidBackground
  // iPad 多任务窗口里 RN SafeAreaView 可能拿不到状态栏安全区，统一用实测值留出顶部
  const topInset = Platform.OS == 'ios' ? insets.top : 0

  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <IOSBackdrop />
      <SizeView />
      {
        safeArea
          ? (
              <View style={{ flex: 1, backgroundColor: background }}>
                <View style={{ height: topInset }} />
                <View style={{ flex: 1, backgroundColor: background }}>
                  {children}
                </View>
              </View>
            )
          : <View style={{ flex: 1, backgroundColor: background }}>{children}</View>
      }
      <IOSToast />
    </View>
  )
}
