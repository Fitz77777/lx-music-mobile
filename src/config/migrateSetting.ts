import { compareVer } from '@/utils'

/** 旧主题 id → 新强调色 id */
const LEGACY_THEME_ACCENTS: Record<string, string> = {
  green: 'green',
  blue: 'blue',
  blue_plus: 'blue',
  orange: 'orange',
  brown: 'orange',
  red: 'red',
  pink: 'pink',
  purple: 'purple',
  ming: 'mint',
  naruto: 'blue',
  grey: 'blue',
  china_ink: 'red',
  happy_new_year: 'red',
  mid_autumn: 'purple',
}

export const migrateOldSetting = (setting: any): Partial<LX.AppSetting> => {
  setting = { ...setting }

  // 迁移 v1 之前的配置
  if (compareVer(setting.version as string, '2.0') < 0) {
    setting['player.startupAutoPlay'] = setting.startupAutoPlay
    setting['player.togglePlayMethod'] = setting.player?.togglePlayMethod
    setting['player.isSavePlayTime'] = setting.player?.isSavePlayTime
    setting['player.cacheSize'] = setting.player?.cacheSize
    setting['player.timeoutExit'] = setting.player?.timeoutExit
    setting['player.timeoutExitPlayed'] = setting.player?.timeoutExitPlayed
    setting['player.isHandleAudioFocus'] = setting.player?.isHandleAudioFocus
    setting['player.isShowLyricTranslation'] = setting.player?.isShowLyricTranslation
    setting['player.isShowLyricRoma'] = setting.player?.isShowLyricRoma
    setting['player.isShowNotificationImage'] = setting.player?.isShowNotificationImage
    setting['player.isS2t'] = setting.player?.isS2t
    setting['playDetail.portrait.style.lrcFontSize'] = setting.player?.portrait?.style?.lrcFontSize
    setting['playDetail.landscape.style.lrcFontSize'] = setting.player?.landscape?.style?.lrcFontSize
    setting['desktopLyric.enable'] = setting.desktopLyric?.enable
    setting['desktopLyric.isLock'] = setting.desktopLyric?.isLock
    setting['desktopLyric.width'] = setting.desktopLyric?.width
    setting['desktopLyric.maxLineNum'] = setting.desktopLyric?.maxLineNum
    setting['desktopLyric.isSingleLine'] = setting.desktopLyric?.isSingleLine
    setting['desktopLyric.showToggleAnima'] = setting.desktopLyric?.showToggleAnima
    setting['desktopLyric.position.x'] = setting.desktopLyric?.position?.x
    setting['desktopLyric.position.y'] = setting.desktopLyric?.position?.y
    setting['desktopLyric.textPosition.x'] = setting.desktopLyric?.textPosition?.x
    setting['desktopLyric.textPosition.y'] = setting.desktopLyric?.textPosition?.y
    setting['desktopLyric.style.fontSize'] = setting.desktopLyric?.style?.fontSize
    setting['desktopLyric.style.opacity'] = setting.desktopLyric?.style?.opacity
    setting['list.isClickPlayList'] = setting.list?.isClickPlayList
    setting['list.isShowSource'] = setting.list?.isShowSource
    setting['list.isSaveScrollLocation'] = setting.list?.isSaveScrollLocation
    setting['list.addMusicLocationType'] = setting.list?.addMusicLocationType
    setting['common.langId'] = setting.langId
    setting['common.apiSource'] = setting.apiSource
    setting['common.sourceNameType'] = setting.sourceNameType
    setting['common.shareType'] = setting.shareType
    setting['common.isAgreePact'] = setting.isAgreePact
    setting['sync.enable'] = setting.sync?.enable
    // 旧版主题 id → 强调色（主题体系已精简为「明暗 + 强调色」）
    setting['theme.accent'] = setting.themeId == 'black' ? 'red' : LEGACY_THEME_ACCENTS[setting.themeId] ?? 'red'
  }


  return setting
}

export const migrateSetting = (setting: any): Partial<LX.AppSetting> => {
  setting = { ...setting }

  // 主题体系精简为「明暗 + 强调色」：旧版主题 id 映射成强调色，其余主题相关配置清掉
  const legacyThemeId = setting['theme.id'] as string | undefined
  if (legacyThemeId && !setting['theme.accent']) {
    setting['theme.accent'] = LEGACY_THEME_ACCENTS[legacyThemeId] ?? 'red'
  }
  delete setting['theme.id']
  delete setting['theme.lightId']
  delete setting['theme.darkId']
  delete setting['theme.hideBgDark']
  delete setting['theme.dynamicBg']
  delete setting['theme.fontShadow']
  delete setting['common.themeId']
  delete setting['common.isAutoTheme']

  if (setting.version == '2.0') setting.version = '2.1'
  if (setting.version == '2.1') {
    if (setting['player.isEnableAudioOffload']) setting['player.isEnableAudioOffload'] = false
  }
  return setting
}
