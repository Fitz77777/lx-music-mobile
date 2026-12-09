import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'

import { usePlayerMusicInfo } from '@/store/player/hook'
import { useWindowSize } from '@/utils/hooks'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useNavigationComponentDidAppear } from '@/navigation'
import commonState from '@/store/common/state'
import Image from '@/components/common/Image'
import IOSText from '@/components/ios/Text'
import { iosPad } from '@/theme/ios/tokens'
import usePlayingMeta from './meta'

/** 封面圆角（原型 .pv-cover-wrap 34px） */
const ART_RADIUS = 34

/**
 * 播放页封面（原型 .pv-cover-wrap / .pv-cover-chip）：
 * 圆角 34、大范围柔和阴影，左下角浮一个音质胶囊。
 * 在封面上下滑或右滑收起播放页。
 */
export default ({ componentId, size: sizeProp }: { componentId: string, size?: number }) => {
  const musicInfo = usePlayerMusicInfo()
  const { width: winWidth, height: winHeight } = useWindowSize()
  const { format } = usePlayingMeta()

  const [animated, setAnimated] = useState(!!commonState.componentIds.playDetail)
  const [pic, setPic] = useState(musicInfo.pic)
  useEffect(() => {
    if (animated) setPic(musicInfo.pic)
  }, [musicInfo.pic, animated])

  useNavigationComponentDidAppear(componentId, () => {
    setAnimated(true)
  })

  // 没有拿到左栏尺寸时的兜底；正常由外层按剩余空间传 size 进来
  const fallbackSize = useMemo(() => {
    return Math.min(
      winWidth * 0.28,
      (winHeight - 160) * 0.45,
      iosPad.artMaxSize,
    )
  }, [winHeight, winWidth])
  const size = sizeProp ?? fallbackSize

  return (
    <View style={{
      borderRadius: ART_RADIUS,
      backgroundColor: 'transparent',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: animated ? 22 : 0 },
      shadowOpacity: animated ? 0.18 : 0,
      shadowRadius: animated ? 34 : 0,
      elevation: animated ? 14 : 0,
    }}>
      <View style={{ borderRadius: ART_RADIUS, overflow: 'hidden' }}>
        <Image
          url={pic}
          nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic}
          style={{ width: size, height: size, borderRadius: ART_RADIUS }}
        />
        {format
          ? (
              <View style={{
                position: 'absolute',
                left: 14,
                bottom: 14,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.7)',
              }}>
                <IOSText size={10} weight="700" color="#1C1C1E" numberOfLines={1}>{format}</IOSText>
              </View>
            )
          : null}
      </View>
    </View>
  )
}
