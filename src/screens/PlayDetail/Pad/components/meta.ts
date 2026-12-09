import { useMemo } from 'react'

import { useI18n } from '@/lang'
import { getSourceColor } from '@/components/ios/sourceColor'
import { usePlayMusicInfo, usePlayQuality } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { getMusicFormat, getQualityFormat } from '../../format'

/**
 * 播放页公共的歌曲来源信息：音源短名、实际/设置音质、品牌色。
 * 封面角标、歌曲信息标签都从这里取，避免两处各写一遍。
 */
export default () => {
  const t = useI18n()
  const playMusicInfo = usePlayMusicInfo()
  const playQuality = usePlayQuality()
  const qualitySetting = useSettingValue('player.playQuality')
  const sourceNameType = useSettingValue('common.sourceNameType')

  return useMemo(() => {
    const raw = playMusicInfo.musicInfo
    const musicInfo = raw && 'progress' in raw ? raw.metadata.musicInfo : raw
    const source = musicInfo?.source ?? ''
    const sourceName = source == 'local'
      ? t('source_local')
      : source
        ? t(`source_${sourceNameType}_${source}` as 'source_alias_wy')
        : ''
    const format = getQualityFormat(playQuality) || getMusicFormat(playMusicInfo.musicInfo, qualitySetting)
    return {
      source,
      sourceName,
      format,
      color: getSourceColor(source),
    }
  }, [playMusicInfo.musicInfo, playQuality, qualitySetting, sourceNameType, t])
}
