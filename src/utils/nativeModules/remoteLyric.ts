import { NativeModules, NativeEventEmitter, Platform } from 'react-native'

const { LyricModule } = NativeModules

/**
 * 蓝牙歌词桥接：只保留向系统通知 / 蓝牙发送歌词事件所需的能力。
 * 桌面悬浮歌词已移除，不再暴露悬浮窗相关方法。
 */
export const isRemoteLyricSupported = Platform.OS == 'android' && !!LyricModule
const unsupportedError = new Error('Remote lyric is not supported on this platform')

export const setSendLyricTextEvent = async(isSend: boolean) => {
  if (!isRemoteLyricSupported) {
    if (isSend) return Promise.reject(unsupportedError)
    return
  }
  return LyricModule.setSendLyricTextEvent(isSend)
}

export const play = async(time: number): Promise<void> => {
  if (!LyricModule) return
  return LyricModule.play(time)
}

export const pause = async(): Promise<void> => {
  if (!LyricModule) return
  return LyricModule.pause()
}

export const setLyric = async(lyric: string, translation: string, romalrc: string): Promise<void> => {
  if (!LyricModule) return
  return LyricModule.setLyric(lyric, translation || '', romalrc || '')
}

export const setPlaybackRate = async(rate: number): Promise<void> => {
  if (!LyricModule) return
  return LyricModule.setPlaybackRate(rate)
}

export const toggleTranslation = async(isShowTranslation: boolean): Promise<void> => {
  if (!LyricModule) return
  return LyricModule.toggleTranslation(isShowTranslation)
}

export const toggleRoma = async(isShowRoma: boolean): Promise<void> => {
  if (!LyricModule) return
  return LyricModule.toggleRoma(isShowRoma)
}

export const onLyricLinePlay = (handler: (lineInfo: { text: string, extendedLyrics: string[] }) => void): () => void => {
  if (!LyricModule) return () => {}
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const eventEmitter = new NativeEventEmitter(LyricModule)
  const eventListener = eventEmitter.addListener('lyric-line-play', event => {
    handler(event as { text: string, extendedLyrics: string[] })
  })

  return () => {
    eventListener.remove()
  }
}
