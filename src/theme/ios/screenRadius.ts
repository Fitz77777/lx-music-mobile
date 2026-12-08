import { Dimensions, NativeModules } from 'react-native'

const nativeRadius = (NativeModules.LXGlassModule as { screenCornerRadius?: number } | undefined)?.screenCornerRadius ?? 0

/** 取不到设备值时按屏宽估算（原型 62 / 402pt ≈ 0.154） */
const fallbackRadius = Math.round(
  Math.min(72, Math.max(44, Dimensions.get('window').width * 0.154)),
)

/** 设备屏幕圆角（播放页下拉/推入页用它，保证和设备圆角一致） */
export const iosScreenRadius = nativeRadius > 0 ? Math.round(nativeRadius) : fallbackRadius

/** 底部弹层 / 搜索页的顶部圆角：与播放页保持一致 */
export const iosSheetTopRadius = iosScreenRadius
