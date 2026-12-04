import { View } from 'react-native'

import Content from './Content'
import TagPanel from './TagList/Panel'

/**
 * 歌单广场：标签筛选统一使用底部浮层（与原型 .sheet 一致），
 * 不再使用左右侧抽屉，主界面只有页面推入和底部浮层两种转场。
 */
export default () => (
  <View style={{ flex: 1 }}>
    <Content />
    <TagPanel />
  </View>
)
