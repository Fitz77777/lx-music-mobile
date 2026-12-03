import { memo } from 'react'
import { View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import PlayInfo from './components/PlayInfo'
import NowPlaying from './components/NowPlaying'
import ControlBtn from './components/ControlBtn'
import SecondaryActions from './components/SecondaryActions'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/** iOS 播放页底部控制区（原型 .p-bottom）：左右内边距由各子块按原型设置 */
export default memo(({ showLyrics, onToggleLyrics }: { showLyrics: boolean, onToggleLyrics: () => void }) => {
  const insets = useSafeAreaInsets()
  const { colors } = useIOSTheme()
  return (
    <View
      style={{ flex: 0, width: '100%', flexDirection: 'column', paddingBottom: 12 + insets.bottom }}
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}
    >
      <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 280 }} width="100%" height={280}>
        <Defs>
          <LinearGradient id="player-bottom-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.canvas} stopOpacity={0} />
            <Stop offset="0.42" stopColor={colors.canvas} stopOpacity={0.72} />
            <Stop offset="1" stopColor={colors.canvas} stopOpacity={0.98} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#player-bottom-fade)" />
      </Svg>
      <NowPlaying />
      <PlayInfo />
      <ControlBtn />
      <SecondaryActions showLyrics={showLyrics} onToggleLyrics={onToggleLyrics} />
    </View>
  )
})
