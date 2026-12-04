import Svg, { Circle, Path } from 'react-native-svg'

/**
 * 播放页 `.pc-top .ib` 的三个图标。
 * 图标字体里的 love / comment / dots-vertical 视觉重量和留白不一致，
 * 这里按原型 SVG 重绘，统一 24 网格 / 1.8 描边 / 22pt 显示尺寸。
 */
const strokeProps = {
  fill: 'none',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/** 比原型的心形更宽更圆一点（更「胖」），视觉重量和评论图标更接近 */
export const PlayerHeart = ({ size = 22, color, filled = false }: {
  size?: number
  color: string
  filled?: boolean
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 20.7s-8.3-5-8.3-10.8A4.65 4.65 0 0 1 12 6.9a4.65 4.65 0 0 1 8.3 3c0 5.8-8.3 10.8-8.3 10.8z"
      stroke={color}
      {...strokeProps}
      strokeWidth={1.9}
      fill={filled ? color : 'none'}
    />
  </Svg>
)

export const PlayerComment = ({ size = 22, color }: { size?: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M20.5 12c0 4.1-3.8 7.5-8.5 7.5-1 0-2-.15-2.9-.43L4.5 20.5l1.3-3.7A7 7 0 0 1 3.5 12C3.5 7.9 7.3 4.5 12 4.5s8.5 3.4 8.5 7.5z"
      stroke={color}
      {...strokeProps}
    />
    <Path d="M8.5 11.2h.01M12 11.2h.01M15.5 11.2h.01" stroke={color} {...strokeProps} />
  </Svg>
)

export const PlayerDots = ({ size = 22, color }: { size?: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={5} r={1.6} fill={color} />
    <Circle cx={12} cy={12} r={1.6} fill={color} />
    <Circle cx={12} cy={19} r={1.6} fill={color} />
  </Svg>
)
