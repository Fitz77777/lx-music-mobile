import { Platform } from 'react-native'

import type { Message } from '@/lang'
import type { SettingScreenIds } from './Main'
import type { SettingsIconName } from './components/SettingsIcon'

export interface IOSSettingSection {
  id: SettingScreenIds
  titleKey: keyof Message
  /** 设置首页的 Lucide 风格线性图标 */
  icon: SettingsIconName
}

export interface IOSSettingGroup {
  titleKey: keyof Message
  items: IOSSettingSection[]
}

/**
 * iOS 设置首页的分组结构。
 * 网络代理目前只有 Android 实现，因此 iOS 不展示 network 分组。
 * 图标统一使用强调色线性图标。
 */
export const IOS_SETTING_GROUPS: IOSSettingGroup[] = [
  {
    titleKey: 'setting_group_general',
    items: [
      { id: 'basic', titleKey: 'setting_basic', icon: 'sliders' },
      { id: 'account', titleKey: 'setting_account', icon: 'user' },
    ],
  },
  {
    titleKey: 'setting_group_playback',
    items: [
      { id: 'source_manage', titleKey: 'setting_source_manage', icon: 'link' },
      { id: 'player', titleKey: 'setting_player', icon: 'play' },
      // 桌面歌词仅有 Android 原生实现，iOS 不展示该入口
    ],
  },
  {
    titleKey: 'setting_group_content',
    items: [
      { id: 'search', titleKey: 'setting_search', icon: 'search' },
      { id: 'list', titleKey: 'setting_list', icon: 'list' },
    ],
  },
  {
    titleKey: 'setting_group_data',
    items: [
      { id: 'sync', titleKey: 'setting_sync', icon: 'cloud' },
      { id: 'backup', titleKey: 'setting_backup', icon: 'drive' },
    ],
  },
  {
    titleKey: 'setting_group_more',
    items: [
      { id: 'other', titleKey: 'setting_other', icon: 'ellipsis' },
      { id: 'version', titleKey: 'setting_version', icon: 'refresh' },
      { id: 'about', titleKey: 'setting_about', icon: 'music' },
    ],
  },
]

/** Android 独有设置项（网络代理没有 iOS 实现） */
export const ANDROID_EXTRA_SECTIONS: Record<string, IOSSettingSection> = {
  network: { id: 'network', titleKey: 'setting_network', icon: 'globe' },
}

/** 当前平台可见的设置分组 */
export const getIOSSettingGroups = (): IOSSettingGroup[] => {
  if (Platform.OS != 'android') return IOS_SETTING_GROUPS
  return IOS_SETTING_GROUPS.map((group) => {
    const items = [...group.items]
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
