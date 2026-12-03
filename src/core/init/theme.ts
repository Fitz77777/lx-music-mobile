import { Appearance } from 'react-native'
import { getIsSupportedAutoTheme, isAndroid, onAppearanceChange } from '@/utils/tools'
import { applyTheme } from '@/core/theme'
import settingState from '@/store/setting/state'
import commonState from '@/store/common/state'
import StatusBar from '@/components/common/StatusBar'
import { Navigation } from 'react-native-navigation'

const updateStatusBarStyle = (isDark: boolean) => {
  if (isAndroid) {
    StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content')
    return
  }
  // iOS 下 RN 的 StatusBar 模块受 UIViewControllerBasedStatusBarAppearance 限制，
  // 需要通过 react-native-navigation 的 statusBar 选项更新已挂载页面的状态栏样式。
  const style = isDark ? 'light' : 'dark'
  for (const componentId of Object.values(commonState.componentIds)) {
    if (componentId) Navigation.mergeOptions(componentId, { statusBar: { style } })
  }
}

export default async(_setting: LX.AppSetting) => {
  applyTheme()

  if (getIsSupportedAutoTheme()) {
    onAppearanceChange(() => {
      // 只有「跟随系统」时才需要跟着系统亮暗重算
      if (settingState.setting['theme.mode'] != 'system') return
      applyTheme()
      updateStatusBarStyle(Appearance.getColorScheme() == 'dark')
    })
  }

  global.state_event.on('configUpdated', (keys) => {
    if (!keys.includes('theme.mode') && !keys.includes('theme.accent')) return
    applyTheme()
  })

  global.state_event.on('themeUpdated', (theme) => {
    updateStatusBarStyle(theme.isDark)
  })
}
