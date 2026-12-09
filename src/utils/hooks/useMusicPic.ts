import { useEffect, useState } from 'react'

import { getCachedMusicPic, getMusicPicKey } from '@/core/music/picCache'

/**
 * 封面更新事件：所有行共用一个全局监听，按歌曲 key 分发。
 * 列表里每个有封面的行都注册监听会堆积几百个回调，这里集中成一份。
 */
const picListeners = new Map<string, Set<() => void>>()
let isGlobalPicListenerReady = false

const ensureGlobalPicListener = () => {
  if (isGlobalPicListenerReady) return
  isGlobalPicListenerReady = true
  global.state_event.on('musicPicUpdated', (key: string) => {
    const listeners = picListeners.get(key)
    if (!listeners) return
    for (const listener of listeners) listener()
  })
}

/**
 * 在线歌曲封面：优先用播放时解析出的封面缓存，回退到列表数据里的缩略图。
 * 列表行使用它之后，「播放过的歌曲」会在当前列表里显示出封面。
 */
export default function useMusicPic(source: string, id: string, fallback?: string | null, enabled = true) {
  const [pic, setPic] = useState(() => enabled ? (getCachedMusicPic(source, id) ?? fallback) : fallback)

  useEffect(() => {
    if (!enabled) {
      setPic(fallback)
      return
    }
    setPic(getCachedMusicPic(source, id) ?? fallback)
    const key = getMusicPicKey(source, id)
    ensureGlobalPicListener()
    let listeners = picListeners.get(key)
    if (!listeners) {
      listeners = new Set()
      picListeners.set(key, listeners)
    }
    const handleUpdate = () => {
      setPic(getCachedMusicPic(source, id) ?? fallback)
    }
    listeners.add(handleUpdate)
    return () => {
      listeners.delete(handleUpdate)
      if (!listeners.size) picListeners.delete(key)
    }
  }, [source, id, fallback, enabled])

  return pic
}
