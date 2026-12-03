/** 从当前播放信息里取一个展示用格式/音质标签，例如 FLAC / 320K / 24bit。 */
export const getMusicFormat = (musicInfo: LX.Player.PlayMusic | null | undefined): string => {
  if (!musicInfo) return ''
  const info = 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
  if (info.source == 'local') return ''
  const quality = info.meta && 'qualitys' in info.meta ? info.meta._qualitys : undefined
  if (!quality) return ''
  if (quality.flac24bit) return '24bit'
  if (quality.flac ?? quality.ape) return 'FLAC'
  if (quality['320k']) return '320K'
  return 'STD'
}
