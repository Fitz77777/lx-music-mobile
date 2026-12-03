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
} from '@/screens'
import { Provider } from '@/store/Provider'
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
} from './screenNames'
import VersionModal from './components/VersionModal'
import PactModal from './components/PactModal'
import SyncModeModal from './components/SyncModeModal'

function WrappedComponent(Component: any) {
  return function inject(props: Record<string, any>) {
    const EnhancedComponent = () => (
      <Provider>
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
  Navigation.registerComponent(SONGLIST_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(SonglistDetail, 'horizontal')))
  Navigation.registerComponent(ARTIST_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(ArtistDetail, 'horizontal')))
  Navigation.registerComponent(ALBUM_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(AlbumDetail, 'horizontal')))
  Navigation.registerComponent(COMMENT_SCREEN, () => WrappedComponent(withOverlayTransition(Comment, 'horizontal')))
  Navigation.registerComponent(VERSION_MODAL, () => WrappedComponent(VersionModal))
  Navigation.registerComponent(PACT_MODAL, () => WrappedComponent(PactModal))
  Navigation.registerComponent(SYNC_MODE_MODAL, () => WrappedComponent(SyncModeModal))
  Navigation.registerComponent(SETTING_SCREEN, () => WrappedComponent(withOverlayTransition(Setting, 'horizontal')))
  Navigation.registerComponent(LIST_DETAIL_SCREEN, () => WrappedComponent(withOverlayTransition(ListDetail, 'horizontal')))

  console.info('All screens have been registered...')
}
