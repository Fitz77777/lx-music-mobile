// @flow

import { Navigation } from 'react-native-navigation'

import {
  Home,
  PlayDetail,
  SonglistDetail,
  ArtistDetail,
  AlbumDetail,
  Comment,
  Setting,
  ListDetail,
  RecommendDaily,
} from '@/screens'
import { Provider } from '@/store/Provider'
import SafeAreaProbe from '@/components/ios/SafeAreaProbe'
import { withOverlayTransition } from './overlayTransition'

import {
  HOME_SCREEN,
  PLAY_DETAIL_SCREEN,
  SONGLIST_DETAIL_SCREEN,
  ARTIST_DETAIL_SCREEN,
  ALBUM_DETAIL_SCREEN,
  COMMENT_SCREEN,
  VERSION_MODAL,
  PACT_MODAL,
  SYNC_MODE_MODAL,
  SETTING_SCREEN,
  LIST_DETAIL_SCREEN,
  RECOMMEND_DAILY_SCREEN,
} from './screenNames'
import VersionModal from './components/VersionModal'
import PactModal from './components/PactModal'
import SyncModeModal from './components/SyncModeModal'

function WrappedComponent(Component: any) {
  return function inject(props: Record<string, any>) {
    const EnhancedComponent = () => (
      <Provider>
        {/* iOS 顶部安全区探针：自管安全区的推入页靠它拿到真实状态栏高度 */}
        <SafeAreaProbe />
        <Component
          {...props}
        />
      </Provider>
    )

    return <EnhancedComponent />
  }
}

export default () => {
  Navigation.registerComponent(HOME_SCREEN, () => WrappedComponent(Home))
  Navigation.registerComponent(PLAY_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(PlayDetail, 'vertical')))
  Navigation.registerComponent(SONGLIST_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(SonglistDetail, 'horizontal', 'both')))
  Navigation.registerComponent(ARTIST_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(ArtistDetail, 'horizontal', 'both')))
  Navigation.registerComponent(ALBUM_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(AlbumDetail, 'horizontal', 'both')))
  Navigation.registerComponent(COMMENT_SCREEN, () => WrappedComponent(withOverlayTransition(Comment, 'horizontal', 'none')))
  Navigation.registerComponent(VERSION_MODAL, () => WrappedComponent(VersionModal))
  Navigation.registerComponent(PACT_MODAL, () => WrappedComponent(PactModal))
  Navigation.registerComponent(SYNC_MODE_MODAL, () => WrappedComponent(SyncModeModal))
  Navigation.registerComponent(SETTING_SCREEN, () => WrappedComponent(withOverlayTransition(Setting, 'horizontal', 'none')))
  Navigation.registerComponent(LIST_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(ListDetail, 'horizontal', 'both')))
  Navigation.registerComponent(RECOMMEND_DAILY_SCREEN, () => WrappedComponent(withOverlayTransition(RecommendDaily, 'horizontal', 'both')))

  console.info('All screens have been registered...')
}
