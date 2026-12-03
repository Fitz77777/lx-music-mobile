import state from './state'

export default {
  setTheme(theme: LX.ActiveTheme) {
    state.theme = theme
    state.shouldUseDarkColors = theme.isDark
    global.state_event.themeUpdated(theme)
  },
}
