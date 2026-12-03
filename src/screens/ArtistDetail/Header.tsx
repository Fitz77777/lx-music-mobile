import { memo, useState } from 'react'
import { Pressable, View } from 'react-native'

import Image from '@/components/common/Image'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'

interface Props {
  artist: any
  componentId: string
}

/** iOS 26 歌手详情头部：圆形头像 + 名称/别名/数量 + 两行简介，顶部由封面取色光晕铺底。 */
export default memo(({ artist }: Props) => {
  const { colors, spacing } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const [isDescExpanded, setDescExpanded] = useState(false)

  const artistName = artist?.name || ''
  const artistAlias = artist?.alias?.length ? artist.alias[0] : ''
  const description = artist?.briefDesc || artist?.desc || ''
  const artistPic = artist?.picUrl || artist?.img1v1Url || artist?.img

  return (
    <View style={{
      paddingTop: insets.top + 6,
      paddingBottom: 12,
      marginBottom: 10,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
    }}>
      <Image
        url={artistPic}
        style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.tertiaryFill }}
      />
      <View style={{ flex: 1, marginLeft: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <IOSText size={18} weight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{artistName}</IOSText>
          {artistAlias
            ? <IOSText size={12} color={colors.secondaryLabel} numberOfLines={1} style={{ marginLeft: spacing.sm, flexShrink: 1 }}>{artistAlias}</IOSText>
            : null}
        </View>
        {artist.albumSize != null || artist.musicSize != null
          ? (
              <IOSText size={11} color={colors.secondaryLabel} numberOfLines={1} allowFontScaling={false} style={{ marginTop: 3 }}>
                {`专辑 ${artist.albumSize ?? 0} · 单曲 ${artist.musicSize ?? 0}`}
              </IOSText>
            )
          : null}
        {description
          ? (
              <Pressable onPress={() => { setDescExpanded(!isDescExpanded) }} hitSlop={4}>
                <IOSText
                  size={12}
                  color={colors.secondaryLabel}
                  numberOfLines={isDescExpanded ? undefined : 2}
                  style={{ marginTop: 4, lineHeight: 17 }}
                >{description}</IOSText>
              </Pressable>
            )
          : null}
      </View>
    </View>
  )
})
