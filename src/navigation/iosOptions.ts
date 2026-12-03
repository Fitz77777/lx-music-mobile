import { type Options } from 'react-native-navigation'
import { getIOSColors } from '@/theme/ios/tokens'
import { getAccentColor } from '@/theme/accents'
import settingState from '@/store/setting/state'
import themeState from '@/store/theme/state'

/**
 * iOS 原生导航栏选项：大标题 + 毛玻璃背景 + 系统返回按钮。
 * 只用于 iOS，Android 继续使用各页面现有的自定义头部。
 * 亮暗与强调色来自「外观设置」。
 */
export const getIOSNavigationOptions = (theme: LX.ActiveTheme, title?: string): Options => {
  const isDark = theme.isDark
  const accent = getAccentColor(settingState.setting['theme.accent'])
  const colors = getIOSColors(isDark)

  return {
    topBar: {
      visible: true,
      drawBehind: false,
      animate: true,
      noBorder: true,
      background: {
        color: colors.barBackgroundOpaque,
        translucent: true,
        blur: true,
      },
      title: {
        text: title,
        color: colors.label,
        fontSize: 17,
        fontWeight: 'bold',
      },
      largeTitle: {
        visible: true,
        color: colors.label,
        fontSize: 34,
        fontWeight: 'bold',
      },
      backButton: {
        color: accent,
        showTitle: true,
        title: global.i18n.t('back'),
      },
      leftButtonColor: accent,
      rightButtonColor: accent,
    },
    statusBar: {
      style: isDark ? 'light' : 'dark',
      animate: true,
    },
    layout: {
      componentBackgroundColor: colors.groupedBackground,
    },
  }
}

/**
 * iOS 设置二级页：不显示原生导航栏。
 * 按原型规范，二级页不设返回按钮和标题，返回由页面内的右滑手势接管
 * （隐藏导航栏时原生返回手势容易失效/被竖向滚动抢走）。
 */
export const getIOSSettingSubpageOptions = (): Options => {
  const isDark = themeState.theme.isDark

  return {
    overlay: {
      interceptTouchOutside: true,
    },
    popGesture: false,
    topBar: {
      visible: false,
      height: 0,
      drawBehind: false,
      animate: true,
    },
    statusBar: {
      style: isDark ? 'light' : 'dark',
      animate: true,
      drawBehind: true,
      backgroundColor: 'transparent',
    },
    layout: {
      componentBackgroundColor: 'transparent',
    },
  }
}
