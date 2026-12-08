import { memo } from 'react'
import { Pressable, View } from 'react-native'

import { type ListInfoItem } from '@/store/songlist/state'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import CoverArt from '@/components/ios/CoverArt'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'

/** iOS 26 歌单卡片（原型 .card）：22pt 圆角封面 + 白色玻璃角标 + 两行标题 */
export default memo(({ item, index, width, showSource, onPress }: {
  item: ListInfoItem
  index: number
  showSource: boolean
  width: number
  onPress: (item: ListInfoItem, index: number) => void
}) => {
  const { spacing } = useIOSTheme()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const t = useI18n()

  if (!item.source) return <View style={{ width, marginBottom: spacing.xl }} />

  const handlePress = () => {
    onPress(item, index)
  }

  const chip = (text: string, icon?: string, bottom = false) => (
    <View style={{
      position: 'absolute',
      left: 10,
      ...(bottom ? { bottom: 10 } : { top: 10 }),
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: 'rgba(255,255,255,0.66)',
      gap: 3,
    }}>
      {icon ? <IOSIcon name={icon} size={8} color="#1C1C1E" /> : null}
      <IOSText size={10.5} weight="600" color="#1C1C1E" numberOfLines={1}>{text}</IOSText>
    </View>
  )

  return (
    <View style={{ width, marginBottom: 18 }}>
      <Pressable onPress={handlePress} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <CoverArt
          url={item.img}
          seed={item.id || item.name}
          width={width}
          height={width}
          radius={22}
          nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_from_${item.id}`}
        >
          {showSource ? chip(t(`source_${sourceNameType}_${item.source}` as 'source_alias_wy')) : null}
          {item.play_count ? chip(item.play_count, 'play', true) : null}
        </CoverArt>
      </Pressable>
      <Pressable onPress={handlePress} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <IOSText
          size={14}
          weight="600"
          numberOfLines={2}
          style={{ marginTop: 9, lineHeight: 19 }}
        >{item.name}</IOSText>
      </Pressable>
    </View>
  )
})
