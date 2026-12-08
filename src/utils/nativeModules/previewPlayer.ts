import { NativeEventEmitter, NativeModules, Platform } from 'react-native'

/**
 * 换源面板的临时试听播放器（iOS 原生 AVPlayer）。
 * 独立于 TrackPlayer，试听不会改动播放器状态 / 播放队列 / 稍后播放。
 */
interface NativePreviewPlayerModule {
  play?: (url: string) => Promise<boolean>
  stop?: () => Promise<boolean>
  addListener?: (eventName: string) => void
  removeListeners?: (count: number) => void
}

export interface PreviewPlayerEvent {
  type: 'ended' | 'error'
  message?: string
}

const PreviewPlayerModule = NativeModules.LXPreviewPlayerModule as NativePreviewPlayerModule | undefined

const emitter = Platform.OS == 'ios' &&
  typeof PreviewPlayerModule?.addListener == 'function' &&
  typeof PreviewPlayerModule?.removeListeners == 'function'
  ? new NativeEventEmitter(PreviewPlayerModule as Required<NativePreviewPlayerModule>)
  : null

export const isPreviewPlayerSupported = Platform.OS == 'ios' && typeof PreviewPlayerModule?.play == 'function'

export const playPreview = async(url: string) => {
  if (!isPreviewPlayerSupported) return
  await PreviewPlayerModule!.play!(url)
}

export const stopPreview = async() => {
  if (!isPreviewPlayerSupported) return
  await PreviewPlayerModule!.stop!().catch(() => {})
}

export const onPreviewPlayerEvent = (listener: (event: PreviewPlayerEvent) => void) => {
  if (!emitter) return () => {}
  const subscription = emitter.addListener('previewEvent', listener)
  return () => {
    subscription.remove()
  }
}
