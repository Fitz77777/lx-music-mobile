import { forwardRef, type ReactNode } from 'react'
import { Pressable, type View } from 'react-native'

import GlassSurface from '@/components/ios/Glass'

interface GlassIconButtonProps {
  onPress: () => void
  label: string
  children: ReactNode
}

/** 播放页歌曲信息右侧的圆形玻璃按钮（原型 .pc-top .ib） */
const GlassIconButton = forwardRef<View, GlassIconButtonProps>(({ onPress, label, children }, ref) => {
  return (
    <Pressable
      ref={ref}
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        marginLeft: 8,
        transform: [{ scale: pressed ? 0.9 : 1 }],
      })}
    >
      <GlassSurface
        radius={20}
        intensity="regular"
        shadow="chip"
        border={false}
        style={{ width: 40, height: 40 }}
        contentStyle={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {children}
      </GlassSurface>
    </Pressable>
  )
})

GlassIconButton.displayName = 'GlassIconButton'

export default GlassIconButton
