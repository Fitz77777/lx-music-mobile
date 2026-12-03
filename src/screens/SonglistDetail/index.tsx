import { useEffect, useRef } from 'react'
import { View } from 'react-native'

import MusicList, { type MusicListType } from './MusicList'
import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import { type ListInfoItem } from '@/store/songlist/state'
import { useIOSPanBack } from '@/navigation/iosGestures'
import PlayerBar from '@/components/player/PlayerBar'
import { ListInfoContext } from './state'
import CoverGlow from '@/components/ios/CoverGlow'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'


export default ({ componentId, info }: { componentId: string, info: ListInfoItem }) => {
  const musicListRef = useRef<MusicListType>(null)
  const isUnmountedRef = useRef(false)
  const panBack = useIOSPanBack(componentId)
  const insets = useSafeAreaInsets()

  useEffect(() => {
    setComponentId(COMPONENT_IDS.songlistDetail, componentId)

    isUnmountedRef.current = false

    musicListRef.current?.loadList(info.source, info.id)


    return () => {
      isUnmountedRef.current = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])


  return (
    <PageContent safeArea={false}>
      <StatusBar />
      <View style={{ flex: 1 }} {...panBack.panHandlers}>
        <CoverGlow uri={info.img} height={insets.top + 300} />
        <BottomOverlayInsetProvider value={insets.bottom + 68}>
          <ListInfoContext.Provider value={info}>
            <MusicList ref={musicListRef} componentId={componentId} />
          </ListInfoContext.Provider>
        </BottomOverlayInsetProvider>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom }}>
          <PlayerBar />
        </View>
      </View>
    </PageContent>
  )
}

// const styles = createStyle({
//   container: {
//     width: '100%',
//     flex: 1,
//     flexDirection: 'row',
//     borderTopWidth: BorderWidths.normal,
//   },
//   content: {
//     flex: 1,
//   },
// })
