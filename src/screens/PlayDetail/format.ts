import { getPlayQuality } from '@/core/music/utils'

/** 把实际播放的音质映射成展示用的格式标签，例如 FLAC / 320K / 24bit。 */
export const getQualityFormat = (quality?: LX.Quality | null): string => {
  switch (quality) {
    case 'flac24bit': return '24bit'
    case 'flac': return 'FLAC'
    case 'ape': return 'APE'
    case 'wav': return 'WAV'
    case '320k': return '320K'
    case '192k': return '192K'
    case '128k': return '128K'
    default: return ''
  }
}

const getAvailableFormat = (quality: LX.Music._MusicQualityType): string => {
  if (quality.flac24bit) return '24bit'
  if (quality.flac ?? quality.ape) return 'FLAC'
  if (quality['320k']) return '320K'
  return 'STD'
}

/**
 * 从歌曲信息的可用音质里取一个展示标签。
 * 传入当前设置时，显示设置会去请求的档位（不支持时自动降级），
 * 避免链接还没解析出来就把最高可用音质显示成 FLAC；不传则退回最高可用音质。
 * 只是播放页在链接还没解析出来时的兜底，实际播放音质请用 getQualityFormat。
 */
export const getMusicFormat = (
  musicInfo: LX.Player.PlayMusic | null | undefined,
  preferredQuality?: LX.Quality,
): string => {
  if (!musicInfo) return ''
  const info = 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
  if (info.source == 'local') return ''
  const quality = info.meta && 'qualitys' in info.meta ? info.meta._qualitys : undefined
  if (!quality) return ''
  if (preferredQuality) {
    // 源脚本还没初始化时 qualityList 为空，getPlayQuality 会一律回落到 128k；
    // 这时先按设置显示，等链接解析成功后以实际音质为准
    const supported = global.lx.qualityList?.[info.source]
    const target = supported?.length
      ? getPlayQuality(preferredQuality, info as LX.Music.MusicInfoOnline)
      : preferredQuality
    const format = getQualityFormat(target)
    if (format) return format
  }
  return getAvailableFormat(quality)
}
