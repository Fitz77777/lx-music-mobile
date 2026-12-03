import { memo } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Circle, G, Path } from 'react-native-svg'

/**
 * 图标字体里没有合适语义的字形（账号/云同步/网络），按车机图标的同一套规格
 * （24 网格 / 1.7 描边 / 圆角端点）自绘。设计稿见 `ui-design/car/icons.html`。
 *
 * 通过 `IOSIcon` 的 name 注册使用：
 *   account      账号（人头 + 肩）
 *   sync-cloud   数据同步（云 + 环形双箭头）
 *   globe        网络设置（地球）
 *   queue        播放队列（三行 + 行首圆点）
 */
export const CUSTOM_ICON_NAMES = ['account', 'sync-cloud', 'globe', 'queue'] as const
export type CustomIconName = typeof CUSTOM_ICON_NAMES[number]

export const hasCustomIcon = (name: string): name is CustomIconName => {
  return (CUSTOM_ICON_NAMES as readonly string[]).includes(name)
}

interface Props {
  name: CustomIconName
  size: number
  color: string
  style?: StyleProp<ViewStyle>
}

// Bootstrap Icons「cloud」轮廓（16 网格），缩放到 24 网格使用
const CLOUD_PATH = 'M4.406 3.342A5.53 5.53 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773 16 11.569 14.502 13 12.687 13H3.781C1.708 13 0 11.366 0 9.318c0-1.763 1.266-3.223 2.942-3.593.143-.863.698-1.723 1.464-2.383z'
// 云同步里的环形双箭头：原图 32 网格，已按 translate(12,12.35) scale(0.65) translate(-16,-17)
// 换算进 24 网格（react-native-svg 对嵌套 G 的复合 transform 支持不稳定，这里把坐标摊平）
const SYNC_LOWER_ARC = 'M8.75 12.35c0 1.795 1.455 3.25 3.25 3.25c.462 0 .9016-.0962 1.2994-.2704'
const SYNC_UPPER_ARC = 'M15.25 12.35c0-1.795-1.455-3.25-3.25-3.25c-.4628 0-.9035.0969-1.302.2717'
const SYNC_ARROW_HEAD_LEFT = 'M7.45 12.35 8.75 11.05 10.05 12.35Z'
const SYNC_ARROW_HEAD_RIGHT = 'M16.55 12.35 15.25 13.65 13.95 12.35Z'

const strokeProps = {
  fill: 'none',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const AccountIcon = ({ size, color, style }: Omit<Props, 'name'>) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <Circle cx={12} cy={8.3} r={3.7} stroke={color} {...strokeProps} />
    <Path
      d="M4.9 20.3c.6-3.5 3.5-5.7 7.1-5.7s6.5 2.2 7.1 5.7"
      stroke={color}
      {...strokeProps}
    />
  </Svg>
)

const SyncCloudIcon = ({ size, color, style }: Omit<Props, 'name'>) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    {/* 云：16 网格缩放到 24（1.36 × 1.25 = 1.7 描边） */}
    <G
      transform={[{ translateX: 2 }, { translateY: 3.2 }, { scale: 1.25 }]}
      stroke={color}
      fill="none"
      strokeWidth={1.36}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={CLOUD_PATH} />
    </G>
    {/* 内部箭头：居中到云的视觉中心（原先的 0.65 缩放 + 1.7 描边已直接换算） */}
    <G stroke={color} fill="none" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d={SYNC_LOWER_ARC} />
      <Path d={SYNC_UPPER_ARC} />
      <Path d={SYNC_ARROW_HEAD_LEFT} />
      <Path d={SYNC_ARROW_HEAD_RIGHT} />
    </G>
  </Svg>
)

const GlobeIcon = ({ size, color, style }: Omit<Props, 'name'>) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <Circle cx={12} cy={12} r={8.6} stroke={color} {...strokeProps} />
    <Path d="M3.6 9.3h16.8M3.6 14.7h16.8" stroke={color} {...strokeProps} />
    <Path
      d="M12 3.4c2.3 2.4 3.6 5.4 3.6 8.6s-1.3 6.2-3.6 8.6c-2.3-2.4-3.6-5.4-3.6-8.6S9.7 5.8 12 3.4Z"
      stroke={color}
      {...strokeProps}
    />
  </Svg>
)

const QueueIcon = ({ size, color, style }: Omit<Props, 'name'>) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <Path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke={color} {...strokeProps} />
  </Svg>
)

const icons: Record<CustomIconName, (props: Omit<Props, 'name'>) => JSX.Element> = {
  account: AccountIcon,
  'sync-cloud': SyncCloudIcon,
  globe: GlobeIcon,
  queue: QueueIcon,
}

/** 自绘图标；未注册的名字返回 null（由调用方回退到字体图标） */
export default memo(({ name, size, color, style }: Props) => {
  const Icon = icons[name]
  return Icon ? <Icon size={size} color={color} style={style} /> : null
})
