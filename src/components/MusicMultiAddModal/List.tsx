import { useMemo, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import Text from '@/components/common/Text'
import { useMyList } from '@/store/list/hook'
import ListItem, { styles as listStyles } from './ListItem'
import CreateUserList from '../MusicAddModal/CreateUserList'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { scaleSizeW } from '@/utils/pixelRatio'

const GAP = scaleSizeW(10)
const PADDING_H = scaleSizeW(15)
const MIN_WIDTH = scaleSizeW(120)

const styles = createStyle({
  list: {
    paddingLeft: 15,
    paddingRight: 15,
    paddingBottom: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})

const EditListItem = ({ itemWidth }: {
  itemWidth: number
}) => {
  const [isEdit, setEdit] = useState(false)
  const theme = useTheme()
  const t = useI18n()

  return (
    <View style={{ width: itemWidth }}>
      <TouchableOpacity
        style={{ ...listStyles.button, borderColor: theme['c-primary-light-200-alpha-700'], borderStyle: 'dashed' }}
        onPress={() => { setEdit(true) }}
      >
        <Text style={{ opacity: isEdit ? 0 : 1 }} numberOfLines={1} size={14} color={theme['c-button-font']}>{t('list_create')}</Text>
      </TouchableOpacity>
      {
        isEdit
          ? <CreateUserList isEdit={isEdit} onHide={() => { setEdit(false) }} />
          : null
      }
    </View>
  )
}

/**
 * 歌单按钮网格。
 *
 * 列宽必须按容器实测宽度算：Dialog 卡片有 maxWidth(360) 与左右 24 的外边距，
 * 之前用 windowSize.width * 0.9 估算会偏大，两列塞不下就整行只剩一个按钮，
 * 右边留一大片空白（手机上尤其明显）。
 */
export default ({ listId, onPress }: {
  listId: string
  onPress: (listInfo: LX.List.MyListInfo) => void
}) => {
  const allList = useMyList().filter(l => l.id != listId)
  const [containerWidth, setContainerWidth] = useState(0)
  const itemWidth = useMemo(() => {
    if (containerWidth <= 0) return MIN_WIDTH
    const w = containerWidth - PADDING_H * 2
    let n = Math.floor((w + GAP) / (MIN_WIDTH + GAP))
    if (n < 1) n = 1
    if (n > 10) n = 10
    return Math.floor((w - GAP * (n - 1)) / n)
  }, [containerWidth])

  return (
    <ScrollView
      style={{ flexGrow: 0 }}
      onLayout={e => { setContainerWidth(e.nativeEvent.layout.width) }}
    >
      <View style={[styles.list, { columnGap: GAP, rowGap: GAP }]} onStartShouldSetResponder={() => true}>
        { allList.map(info => <ListItem key={info.id} listInfo={info} onPress={onPress} width={itemWidth} />) }
        <EditListItem itemWidth={itemWidth} />
      </View>
    </ScrollView>
  )
}
