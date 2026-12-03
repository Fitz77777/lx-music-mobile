import { Navigation, type Options } from 'react-native-navigation'
import { Appearance, Platform } from 'react-native'
// import { InteractionManager } from 'react-native'

import {
  HOME_SCREEN,
  PLAY_DETAIL_SCREEN,
  SONGLIST_DETAIL_SCREEN,
  ARTIST_DETAIL_SCREEN,
  ALBUM_DETAIL_SCREEN,
  COMMENT_SCREEN,
  LIST_DETAIL_SCREEN,
  RECOMMEND_DAILY_SCREEN,
  // SETTING_SCREEN,
} from './screenNames'

import themeState from '@/store/theme/state'
import { getStatusBarStyle } from './utils'
import { getIOSColors } from '@/theme/ios/tokens'
import { type ListInfoItem } from '@/store/songlist/state'

/** 推入页原生底色：iOS 用舞台渐变起点，避免状态栏/回弹区露出白底或主题色 */
const getPageBackground = () => {
  if (Platform.OS == 'ios') return getIOSColors(Appearance.getColorScheme() == 'dark').stageA
  return themeState.theme['c-content-background']
}

/** 全屏推入页统一用 overlay，交给 JS 做转场与手势 */
const getOverlayOptions = (): Options => ({
  overlay: { interceptTouchOutside: true },
  statusBar: {
    drawBehind: true,
    visible: true,
    style: getStatusBarStyle(themeState.theme.isDark),
    backgroundColor: 'transparent',
  },
  layout: {
    componentBackgroundColor: 'transparent',
  },
})

const showOverlayScreen = (name: string, passProps?: Record<string, any>) => {
  void Navigation.showOverlay({
    component: {
      name,
      passProps,
      options: getOverlayOptions(),
    },
  })
}


// const store = getStore()
// const getTheme = () => getter('common', 'theme')(store.getState())

export async function pushHomeScreen() {
  /*
    Navigation.setDefaultOptions({
      topBar: {
        background: {
          color: '#039893',
        },
        title: {
          color: 'white',
        },
        backButton: {
          title: '', // Remove previous screen name from back button
          color: 'white',
        },
        buttonColor: 'white',
      },
      statusBar: {
        style: 'light',
      },
      layout: {
        orientation: ['portrait'],
      },
      bottomTabs: {
        titleDisplayMode: 'alwaysShow',
      },
      bottomTab: {
        textColor: 'gray',
        selectedTextColor: 'black',
        iconColor: 'gray',
        selectedIconColor: 'black',
      },
    })
  */

  const theme = themeState.theme
  return Navigation.setRoot({
    root: {
      stack: {
        children: [{
          component: {
            name: HOME_SCREEN,
            options: {
              topBar: {
                visible: false,
                height: 0,
                drawBehind: false,
              },
              statusBar: {
                drawBehind: true,
                visible: true,
                style: getStatusBarStyle(theme.isDark),
                backgroundColor: 'transparent',
              },
              navigationBar: {
                // visible: false,
                backgroundColor: theme['c-content-background'],
              },
              layout: {
                // iOS 页面底色是分组灰，组件背景保持同色，避免底部安全区/回弹时露出 LX 主题底色
                componentBackgroundColor: getPageBackground(),
              },
            },
          },
        }],
      },
    },
  })
}
export function pushPlayDetailScreen(_componentId: string, _skipAnimation = false) {
  requestAnimationFrame(() => { showOverlayScreen(PLAY_DETAIL_SCREEN) })
}

export function pushSonglistDetailScreen(_componentId: string, info: ListInfoItem) {
  requestAnimationFrame(() => { showOverlayScreen(SONGLIST_DETAIL_SCREEN, { info }) })
}

export interface ArtistInfoPassProps {
  id: string
  name: string
  source?: string
}
export interface AlbumInfoPassProps {
  id: string
  name: string
  author?: string
  img?: string
  artists?: Array<{ id: string, name: string }>
  size?: number
  publishTime?: number
  source?: string
}

export function pushArtistDetailScreen(_componentId: string, artistInfo: ArtistInfoPassProps) {
  requestAnimationFrame(() => { showOverlayScreen(ARTIST_DETAIL_SCREEN, { artistInfo }) })
}

export function pushAlbumDetailScreen(_componentId: string, albumInfo: AlbumInfoPassProps) {
  requestAnimationFrame(() => { showOverlayScreen(ALBUM_DETAIL_SCREEN, { albumInfo }) })
}

export function pushListDetailScreen(_componentId: string, listId: string, title: string) {
  requestAnimationFrame(() => { showOverlayScreen(LIST_DETAIL_SCREEN, { listId, title }) })
}

export function pushRecommendDailyScreen(_componentId: string, source: LX.OnlineSource) {
  requestAnimationFrame(() => { showOverlayScreen(RECOMMEND_DAILY_SCREEN, { source }) })
}

export function pushCommentScreen(_componentId: string) {
  requestAnimationFrame(() => { showOverlayScreen(COMMENT_SCREEN) })
}

// export function pushSettingScreen(componentId: string) {
//   /*
//     Navigation.setDefaultOptions({
//       topBar: {
//         background: {
//           color: '#039893',
//         },
//         title: {
//           color: 'white',
//         },
//         backButton: {
//           title: '', // Remove previous screen name from back button
//           color: 'white',
//         },
//         buttonColor: 'white',
//       },
//       statusBar: {
//         style: 'light',
//       },
//       layout: {
//         orientation: ['portrait'],
//       },
//       bottomTabs: {
//         titleDisplayMode: 'alwaysShow',
//       },
//       bottomTab: {
//         textColor: 'gray',
//         selectedTextColor: 'black',
//         iconColor: 'gray',
//         selectedIconColor: 'black',
//       },
//     })
//   */
//     const theme = themeState.theme

//     void Navigation.push(componentId, {
//       component: {
//         name: SETTING_SCREEN,
//         options: {
//           topBar: {
//             visible: false,
//             height: 0,
//             drawBehind: false,
//           },
//           statusBar: {
//             drawBehind: true,
//             visible: true,
//             style: getStatusBarStyle(theme.isDark),
//             backgroundColor: 'transparent',
//           },
//           navigationBar: {
//             // visible: false,
//             backgroundColor: theme['c-content-background'],
//           },
//           layout: {
//             componentBackgroundColor: theme['c-content-background'],
//           },
//           animations: {
//             push: {
//               content: {
//                 translationX: {
//                   from: windowSizeTools.getSize().width,
//                   to: 0,
//                   duration: 300,
//                 },
//               },
//             },
//             pop: {
//               content: {
//                 translationX: {
//                   from: 0,
//                   to: windowSizeTools.getSize().width,
//                   duration: 300,
//                 },
//               },
//             },
//           },
//         },
//       },
//   })
// }

/*
export function pushSingleScreenApp() {
  Navigation.setRoot({
    root: {
      stack: {
        children: [{
          component: {
            name: SINGLE_APP_SCREEN,
            options: {
              topBar: {
                title: {
                  text: 'SINGLE SCREEN APP',
                },
                leftButtons: [
                  {
                    id: 'nav_user_btn',
                    icon: require('assets/icons/ic_nav_user.png'),
                    color: 'white',
                  },
                ],
                rightButtons: [
                  {
                    id: 'nav_logout_btn',
                    icon: require('assets/icons/ic_nav_logout.png'),
                    color: 'white',
                  },
                ],
              },
            },
          },
        }],
      },
    },
  })
}

export function pushTabBasedApp() {
  Navigation.setRoot({
    root: {
      bottomTabs: {
        children: [{
          stack: {
            children: [{
              component: {
                name: TAB1_SCREEN,
                options: {
                  topBar: {
                    title: {
                      text: 'TAB 1',
                    },
                    leftButtons: [
                      {
                        id: 'nav_user_btn',
                        icon: require('assets/icons/ic_nav_user.png'),
                        color: 'white',
                      },
                    ],
                    rightButtons: [
                      {
                        id: 'nav_logout_btn',
                        icon: require('assets/icons/ic_nav_logout.png'),
                        color: 'white',
                      },
                    ],
                  },
                },
              },
            }],
            options: {
              bottomTab: {
                icon: require('assets/icons/ic_tab_home.png'),
                testID: 'FIRST_TAB_BAR_BUTTON',
                text: 'Tab1',
              },
            },
          },
        },
        {
          stack: {
            children: [{
              component: {
                name: TAB2_SCREEN,
                options: {
                  topBar: {
                    title: {
                      text: 'TAB 2',
                    },
                    leftButtons: [
                      {
                        id: 'nav_user_btn',
                        icon: require('assets/icons/ic_nav_user.png'),
                        color: 'white',
                      },
                    ],
                    rightButtons: [
                      {
                        id: 'nav_logout_btn',
                        icon: require('assets/icons/ic_nav_logout.png'),
                        color: 'white',
                      },
                    ],
                  },
                },
              },
            }],
            options: {
              bottomTab: {
                icon: require('assets/icons/ic_tab_menu.png'),
                testID: 'SECOND_TAB_BAR_BUTTON',
                text: 'Tab2',
              },
            },
          },
        }],
      },
    },
  })
}
 */
