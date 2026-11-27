import { View } from 'react-native'
import Aside from './Aside'
import PlayerBar from '@/components/player/PlayerBar'
import StatusBar from '@/components/common/StatusBar'
import Header from './Header'
import Main from './Main'
import SearchEntry from '@/components/common/SearchEntry'
import { useNavActiveId } from '@/store/common/hook'
import { createStyle } from '@/utils/tools'

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'row',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
  },
})

export default () => {
  const activeId = useNavActiveId()
  return (
    <>
      <StatusBar />
      <View style={styles.container}>
        <Aside />
        <View style={styles.content}>
          <Header />
          {activeId == 'nav_search' ? null : <SearchEntry />}
          <Main />
          <PlayerBar isHome />
        </View>
      </View>
    </>
  )
}
