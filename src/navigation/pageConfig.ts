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

export type PageTransitionMode = 'horizontal' | 'vertical'
export type PageChromeMode = 'both' | 'none'

export interface PageConfig {
  mode: PageTransitionMode
  chrome: PageChromeMode
}

/**
 * 推入页的转场与底部 Chrome 配置。
 *
 * 这些页面现在渲染在首页的页面栈里（见 PageStack），不再使用 RNN overlay，
 * 这样底部 Chrome 可以和首页共用同一套、同一个实例，切换页面时只改变它背后的内容，
 * 和首页标签切换时的玻璃表现一致。
 */
export const PAGE_CONFIG: Record<string, PageConfig> = {
  [PLAY_DETAIL_SCREEN]: { mode: 'vertical', chrome: 'none' },
  [SONGLIST_DETAIL_SCREEN]: { mode: 'horizontal', chrome: 'both' },
  [ARTIST_DETAIL_SCREEN]: { mode: 'horizontal', chrome: 'both' },
  [ALBUM_DETAIL_SCREEN]: { mode: 'horizontal', chrome: 'both' },
  [COMMENT_SCREEN]: { mode: 'horizontal', chrome: 'none' },
  [LIST_DETAIL_SCREEN]: { mode: 'horizontal', chrome: 'both' },
  [LEADERBOARD_DETAIL_SCREEN]: { mode: 'horizontal', chrome: 'both' },
  [RECOMMEND_DAILY_SCREEN]: { mode: 'horizontal', chrome: 'both' },
  [SETTING_SCREEN]: { mode: 'horizontal', chrome: 'none' },
}
