import { forwardRef, type ReactNode } from 'react'
import { Pressable, type View } from 'react-native'

interface GlassIconButtonProps {
  onPress: () => void
  label: string
  children: ReactNode
}

/** 播放页歌曲信息右侧的图标按钮（原型 .pc-top .ib，无底色） */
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
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.9 : 1 }],
      })}
    >
      {children}
    </Pressable>
  )
})

GlassIconButton.displayName = 'GlassIconButton'

export default GlassIconButton
