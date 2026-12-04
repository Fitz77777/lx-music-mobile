import { memo } from 'react'

import IOSSlider from '@/components/ios/Slider'

export interface SliderProps {
  value: number
  minimumValue?: number
  maximumValue?: number
  step?: number
  disabled?: boolean
  onSlidingStart?: () => void
  onSlidingComplete?: (value: number) => void
  onValueChange?: (value: number) => void
}

/** iOS 滑杆：强调色轨道 + 系统灰底 */
export default memo(({ value, minimumValue, maximumValue, onSlidingStart, onSlidingComplete, onValueChange, step }: SliderProps) => {
  return (
    <IOSSlider
      value={value}
      minimumValue={minimumValue}
      maximumValue={maximumValue}
      onSlidingStart={onSlidingStart}
      onSlidingComplete={onSlidingComplete}
      onValueChange={onValueChange}
      step={step}
    />
  )
})
