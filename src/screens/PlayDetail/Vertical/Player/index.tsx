import { memo } from 'react'
import { View } from 'react-native'

import MoreBtn from './components/MoreBtn'
import PlayInfo from './components/PlayInfo'
import NowPlaying from './components/NowPlaying'
import ControlBtn from './components/ControlBtn'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'

/** iOS 播放页底部控制区（原型 .p-bottom）：左右内边距由各子块按原型设置 */
export default memo(() => {
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{ flex: 0, width: '100%', flexDirection: 'column', paddingBottom: 22 + insets.bottom }}
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}
    >
      <NowPlaying />
      <PlayInfo />
      <ControlBtn />
      <MoreBtn />
    </View>
  )
})
