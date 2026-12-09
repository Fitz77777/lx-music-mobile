import { Dimensions, NativeModules } from 'react-native'

const nativeRadius = (NativeModules.LXGlassModule as { screenCornerRadius?: number } | undefined)?.screenCornerRadius ?? 0

const windowWidth = Dimensions.get('window').width
/**
 * 取不到设备值时的回退：
 *  - 手机按屏宽估算（原型 62 / 402pt ≈ 0.154）
 *  - 平板不接受手机公式（1180pt 会被钳到 72，明显过大），统一用 30
 */
const fallbackRadius = windowWidth >= 700
  ? 30
  : Math.round(Math.min(72, Math.max(44, windowWidth * 0.154)))

/** 设备屏幕圆角（播放页下拉/推入页用它，保证和设备圆角一致） */
export const iosScreenRadius = nativeRadius > 0 ? Math.round(nativeRadius) : fallbackRadius

/** 底部弹层 / 搜索页的顶部圆角：与播放页保持一致 */
export const iosSheetTopRadius = iosScreenRadius
