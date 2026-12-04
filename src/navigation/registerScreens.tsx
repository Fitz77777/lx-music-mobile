// @flow

import { Navigation } from 'react-native-navigation'

import { Home } from '@/screens'
import { Provider } from '@/store/Provider'
import SafeAreaProbe from '@/components/ios/SafeAreaProbe'

import {
  HOME_SCREEN,
  VERSION_MODAL,
  PACT_MODAL,
  SYNC_MODE_MODAL,
} from './screenNames'
import VersionModal from './components/VersionModal'
import PactModal from './components/PactModal'
import SyncModeModal from './components/SyncModeModal'

function WrappedComponent(Component: any) {
  return function inject(props: Record<string, any>) {
    const EnhancedComponent = () => (
      <Provider>
        {/* iOS 顶部安全区探针：自管安全区的页面靠它拿到真实状态栏高度 */}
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
  // 首页仍是 RNN 的根页面；所有推入页现在渲染在首页内部的 PageStack 里
  Navigation.registerComponent(HOME_SCREEN, () => WrappedComponent(Home))
  Navigation.registerComponent(VERSION_MODAL, () => WrappedComponent(VersionModal))
  Navigation.registerComponent(PACT_MODAL, () => WrappedComponent(PactModal))
  Navigation.registerComponent(SYNC_MODE_MODAL, () => WrappedComponent(SyncModeModal))

  console.info('All screens have been registered...')
}
