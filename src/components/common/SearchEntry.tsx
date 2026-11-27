import { memo } from 'react'
import { Pressable, type StyleProp, type ViewStyle } from 'react-native'

import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import { createStyle } from '@/utils/tools'

/** Pad / 横屏顶部的全局搜索入口，点击进入隐藏的搜索页 */
export default memo(({ style }: { style?: StyleProp<ViewStyle> }) => {
  const t = useI18n()
  const theme = useTheme()

  return (
    <Pressable
      onPress={() => { setNavActiveId('nav_search') }}
      style={[
        styles.bar,
        { backgroundColor: theme['c-primary-input-background'] },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={t('nav_search')}
    >
      <Icon name="search-2" size={16} color={theme['c-font-label']} />
      <Text size={14} color={theme['c-font-label']} style={styles.text}>{t('search_input_placeholder')}</Text>
    </Pressable>
  )
})

const styles = createStyle({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    gap: 8,
  },
  text: {
    flex: 1,
  },
})
