import {
  setSendLyricTextEvent,
  setLyric,
  play,
  pause,
  setPlaybackRate,
  toggleTranslation,
  toggleRoma,
  onLyricLinePlay,
} from '@/utils/nativeModules/remoteLyric'
import settingState from '@/store/setting/state'
import playerState from '@/store/player/state'
import { tranditionalize } from '@/utils/simplify-chinese-main'
import { getPosition } from '@/plugins/player/utils'
import { getLyricPayload } from '@/core/lyricInfo'

export { onLyricLinePlay }

export const playRemoteLyric = play
export const pauseRemoteLyric = pause
export const setRemoteLyric = setLyric
export const setRemoteLyricPlaybackRate = setPlaybackRate
export const toggleRemoteLyricTranslation = toggleTranslation
export const toggleRemoteLyricRoma = toggleRoma

/**
 * 蓝牙歌词：把逐行歌词推送到系统通知 / 蓝牙设备。
 * 桌面悬浮歌词已移除，这里只负责蓝牙歌词所需的歌词事件。
 */
export const showRemoteLyric = async(isSend: boolean) => {
  await setSendLyricTextEvent(isSend)
  if (isSend) {
    let { lyric: lrc, tlrc, rlrc } = getLyricPayload(playerState.musicInfo)
    if (settingState.setting['player.isS2t']) {
      lrc = tranditionalize(lrc)
      tlrc = tranditionalize(tlrc)
    }
    await setLyric(lrc, tlrc, rlrc)
    if (playerState.isPlay && !global.lx.gettingUrlId) {
      void getPosition().then(position => {
        void play(position * 1000)
      })
    }
  }
}
