import { Pressable, View } from 'react-native'
import { useI18n } from '@/lang'
import { useNavActiveId } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from '@/components/ios/Text'

/**
 * iOS 26 大标题栏：只服务「设置」页。
 * 推荐 / 歌单 / 排行榜 / 我的都已把大标题放进各自滚动内容里（原型行为）。
 */
export default () => {
  const t = useI18n()
  const id = useNavActiveId()
  const { accent } = useIOSTheme()

  // 其余页面自带页头，这里不再重复
  if (id != 'nav_setting') return null

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      paddingTop: 6,
      paddingHorizontal: 20,
      paddingBottom: 10,
    }}>
      <IOSText size={30} weight="700" numberOfLines={1} style={{ flex: 1, letterSpacing: -0.4 }}>
        {t('nav_setting')}
      </IOSText>
      <View style={{ marginBottom: 5 }}>
        <Pressable
          onPress={() => { setNavActiveId('nav_love') }}
          hitSlop={8}
          accessibilityRole="button"
          style={{ paddingHorizontal: 8, paddingVertical: 6 }}
        >
          <IOSText size={17} weight="600" color={accent}>{t('done')}</IOSText>
        </Pressable>
      </View>
    </View>
  )
}
