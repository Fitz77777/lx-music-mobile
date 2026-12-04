import { addPlayedList, clearPlayedList } from '@/core/player/playedList'
import { addPlayHistory } from '@/core/player/playHistory'
import { pause, playNext } from '@/core/player/player'
import { setStatusText, setIsPlay } from '@/core/player/playStatus'
// import { resetPlayerMusicInfo } from '@/core/player/playInfo'
import { setStop } from '@/plugins/player'
import { delayUpdateMusicInfo, updateMetaData } from '@/plugins/player/playList'
import { soundEffectController } from '@/plugins/player/soundEffect'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { onHeadphonesDisconnected } from '@/utils/nativeModules/utils'
import { Platform } from 'react-native'


export default async(setting: LX.AppSetting) => {
  const setPlayStatus = () => {
    setIsPlay(true)
  }
  const setPauseStatus = () => {
    setIsPlay(false)
    if (global.lx.isPlayedStop) void pause()
  }

  const handleEnded = () => {
    // setTimeout(() => {
    if (global.lx.isPlayedStop) {
      setStatusText(global.i18n.t('player__end'))
      return
    }
    // resetPlayerMusicInfo()
    // global.app_event.stop()
    setStatusText(global.i18n.t('player__end'))
    void playNext(true)
    // })
  }

  const setStopStatus = () => {
    setIsPlay(false)
    setStatusText('')
    void setStop()
  }

  const updatePic = () => {
    if (!settingState.setting['player.isShowNotificationImage']) return
    if (playerState.playMusicInfo.musicInfo && playerState.musicInfo.pic) {
      delayUpdateMusicInfo(playerState.musicInfo)
    }
  }

  const refreshNowPlaying = () => {
    if (!playerState.playMusicInfo.musicInfo) return
    void updateMetaData(playerState.musicInfo, playerState.isPlay, playerState.lastLyric, true)
  }

  // 记录最近播放：playMusicInfo 变化表示开始播放一首新歌（停止时会变成 null）
  const handlePlayMusicInfoChanged: typeof global.state_event.playMusicInfoChanged = () => {
    const { musicInfo, listId, isTempPlay } = playerState.playMusicInfo
    if (!musicInfo) return
    void addPlayHistory({ musicInfo, listId, isTempPlay })
  }

  const handleConfigUpdated: typeof global.state_event.configUpdated = (keys, settings) => {
    if (keys.includes('player.togglePlayMethod')) {
      const newValue = settings['player.togglePlayMethod']
      if (playerState.playedList.length) clearPlayedList()
      const playMusicInfo = playerState.playMusicInfo
      if (newValue == 'random' && playMusicInfo.musicInfo && !playMusicInfo.isTempPlay) addPlayedList({ ...(playMusicInfo as LX.Player.PlayMusicInfo) })
    }
    if (keys.some(soundEffectController.isSettingKey)) void soundEffectController.applyCurrentConfig()
  }


  global.app_event.on('play', setPlayStatus)
  global.app_event.on('pause', setPauseStatus)
  global.app_event.on('error', setPauseStatus)
  global.app_event.on('stop', setStopStatus)
  global.app_event.on('playerEnded', handleEnded)
  global.app_event.on('picUpdated', updatePic)
  global.app_event.on('musicToggled', refreshNowPlaying)
  global.app_event.on('lyricUpdated', refreshNowPlaying)
  global.state_event.on('configUpdated', handleConfigUpdated)
  global.state_event.on('playMusicInfoChanged', handlePlayMusicInfoChanged)
  void soundEffectController.applyCurrentConfig()

  if (Platform.OS == 'ios') {
    onHeadphonesDisconnected(() => {
      if (!playerState.isPlay) return
      void pause()
    })
  }
}
