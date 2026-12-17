import type { ComponentType } from 'react'

import PlayDetail from '@/screens/PlayDetail'
import SonglistDetail from '@/screens/SonglistDetail'
import ArtistDetail from '@/screens/ArtistDetail'
import AlbumDetail from '@/screens/AlbumDetail'
import Comment from '@/screens/Comment'
import Setting from '@/screens/Setting'
import ListDetail from '@/screens/ListDetail'
import LeaderboardDetail from '@/screens/LeaderboardDetail'
import RecommendDaily from '@/screens/RecommendDaily'

import { withOverlayTransition } from './overlayTransition'
import { PAGE_CONFIG } from './pageConfig'
import {
  PLAY_DETAIL_SCREEN,
  SONGLIST_DETAIL_SCREEN,
  ARTIST_DETAIL_SCREEN,
  ALBUM_DETAIL_SCREEN,
  COMMENT_SCREEN,
  LIST_DETAIL_SCREEN,
  LEADERBOARD_DETAIL_SCREEN,
  RECOMMEND_DAILY_SCREEN,
  SETTING_SCREEN,
} from './screenNames'

const SCREENS: Record<string, ComponentType<any>> = {
  [PLAY_DETAIL_SCREEN]: PlayDetail,
  [SONGLIST_DETAIL_SCREEN]: SonglistDetail,
  [ARTIST_DETAIL_SCREEN]: ArtistDetail,
  [ALBUM_DETAIL_SCREEN]: AlbumDetail,
  [COMMENT_SCREEN]: Comment,
  [LIST_DETAIL_SCREEN]: ListDetail,
  [LEADERBOARD_DETAIL_SCREEN]: LeaderboardDetail,
  [RECOMMEND_DAILY_SCREEN]: RecommendDaily,
  [SETTING_SCREEN]: Setting,
}

/**
 * 页面组件 + 对应的转场配置。模块加载时只创建一次包装组件，
 * 避免 PageStack 每次渲染都生成新的组件类型导致页面重挂载。
 */
export const PAGE_COMPONENTS: Record<string, ComponentType<any>> = {}

for (const [name, config] of Object.entries(PAGE_CONFIG)) {
  const Screen = SCREENS[name]
  if (!Screen) continue
  PAGE_COMPONENTS[name] = withOverlayTransition(Screen, config.mode, config.chrome)
}
