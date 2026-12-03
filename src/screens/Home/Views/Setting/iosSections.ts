import { Platform } from 'react-native'

import type { Message } from '@/lang'
import type { SettingScreenIds } from './Main'

export interface IOSSettingSection {
  id: SettingScreenIds
  titleKey: keyof Message
  /** icomoon 图标名 */
  icon: string
  /** 图标底色（原型 .gi-ic），白色线性图标盖在上面 */
  color: string
}

export interface IOSSettingGroup {
  titleKey: keyof Message
  items: IOSSettingSection[]
}

/**
 * iOS 设置首页的分组结构。
 * 网络代理目前只有 Android 实现，因此 iOS 不展示 network 分组。
 * 图标使用彩色圆角方块（原型 .gi-ic）。
 */
export const IOS_SETTING_GROUPS: IOSSettingGroup[] = [
  {
    titleKey: 'setting_group_general',
    items: [
      { id: 'basic', titleKey: 'setting_basic', icon: 'setting', color: '#8E8E93' },
      { id: 'account', titleKey: 'setting_account', icon: 'account', color: '#0A84FF' },
    ],
  },
  {
    titleKey: 'setting_group_playback',
    items: [
      { id: 'player', titleKey: 'setting_player', icon: 'play', color: '#FF2D55' },
      // 桌面歌词仅有 Android 原生实现，iOS 不展示该入口
    ],
  },
  {
    titleKey: 'setting_group_content',
    items: [
      { id: 'search', titleKey: 'setting_search', icon: 'search-2', color: '#0A84FF' },
      { id: 'list', titleKey: 'setting_list', icon: 'list-order', color: '#FF9500' },
    ],
  },
  {
    titleKey: 'setting_group_data',
    items: [
      { id: 'sync', titleKey: 'setting_sync', icon: 'sync-cloud', color: '#34C759' },
      { id: 'backup', titleKey: 'setting_backup', icon: 'sd-card', color: '#5AC8FA' },
    ],
  },
  {
    titleKey: 'setting_group_more',
    items: [
      { id: 'other', titleKey: 'setting_other', icon: 'dots-vertical', color: '#8E8E93' },
      { id: 'version', titleKey: 'setting_version', icon: 'available_updates', color: '#0A84FF' },
      { id: 'about', titleKey: 'setting_about', icon: 'logo', color: '#FF2D55' },
    ],
  },
]

/** Android 独有设置项（网络代理、桌面歌词没有 iOS 实现） */
export const ANDROID_EXTRA_SECTIONS: Record<string, IOSSettingSection> = {
  lyric_desktop: { id: 'lyric_desktop', titleKey: 'setting_lyric_desktop', icon: 'lyric-on', color: '#BF5AF2' },
  network: { id: 'network', titleKey: 'setting_network', icon: 'globe', color: '#5E5CE6' },
}

/** 当前平台可见的设置分组 */
export const getIOSSettingGroups = (): IOSSettingGroup[] => {
  if (Platform.OS != 'android') return IOS_SETTING_GROUPS
  return IOS_SETTING_GROUPS.map((group) => {
    const items = [...group.items]
    if (group.titleKey == 'setting_group_playback') items.push(ANDROID_EXTRA_SECTIONS.lyric_desktop)
    if (group.titleKey == 'setting_group_data') items.unshift(ANDROID_EXTRA_SECTIONS.network)
    return { titleKey: group.titleKey, items }
  })
}

export const findIOSSettingSection = (id: SettingScreenIds): IOSSettingSection | undefined => {
  if (ANDROID_EXTRA_SECTIONS[id]) return ANDROID_EXTRA_SECTIONS[id]
  for (const group of IOS_SETTING_GROUPS) {
    const item = group.items.find(item => item.id == id)
    if (item) return item
  }
  return undefined
}
