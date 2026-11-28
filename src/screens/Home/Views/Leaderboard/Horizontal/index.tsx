import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'

import LeftBar, { type LeftBarType, type LeftBarProps } from './LeftBar'
import MusicList, { type MusicListType } from '../MusicList'
import { getLeaderboardSetting, saveLeaderboardSetting } from '@/utils/data'
import { getBoardsList } from '@/core/leaderboard'
import boardState, { type BoardItem } from '@/store/leaderboard/state'
import { useI18n } from '@/lang'
import { useIsCollected } from '@/utils/hooks'
import IOSButton from '@/components/ios/Button'
import { handleCollect, handlePlay } from '../listAction'
// import { BorderWidths } from '@/theme'
// import { useTheme } from '@/store/theme/hook'


export default () => {
  const leftBarRef = useRef<LeftBarType>(null)
  const musicListRef = useRef<MusicListType>(null)
  const isUnmountedRef = useRef(false)
  // const theme = useTheme()
  const t = useI18n()
  const [meta, setMeta] = useState<{ id: string, name: string, count: number }>({ id: '', name: '', count: 0 })
  const collected = useIsCollected([meta.id, meta.id ? `board__${meta.id}` : undefined])

  const handleLoaded = () => {
    const info = boardState.listDetailInfo
    const name = info.source
      ? boardState.boards[info.source]?.list?.find(item => item.id == info.id)?.name ?? ''
      : ''
    setMeta({ id: info.id, name, count: info.list.length })
  }

  const handlePlayAll = () => {
    const info = boardState.listDetailInfo
    if (!info.id) return
    void handlePlay(info.id, info.list, 0)
  }

  const handleCollectBoard = () => {
    const info = boardState.listDetailInfo
    if (!info.id || !info.source) return
    void handleCollect(info.id, meta.name, info.source)
  }

  const resolveBoardId = (list: BoardItem[], boardId: string | null) => {
    if (!list.length) return null
    return list.some(item => item.id == boardId) ? boardId : list[0].id
  }

  const handleChangeBound: LeftBarProps['onChangeList'] = (source, id) => {
    // 切换榜单时先清空，避免加载完成前误操作上一个榜单
    setMeta({ id: '', name: '', count: 0 })
    musicListRef.current?.loadList(source, id)
    void saveLeaderboardSetting({
      source,
      boardId: id,
    })
  }

  useEffect(() => {
    isUnmountedRef.current = false
    void getLeaderboardSetting().then(({ source, boardId }) => {
      void getBoardsList(source).then(list => {
        const resolvedId = resolveBoardId(list, boardId)
        if (!resolvedId) return
        leftBarRef.current?.setBound(source, resolvedId)
        musicListRef.current?.loadList(source, resolvedId)
        if (resolvedId != boardId) {
          void saveLeaderboardSetting({
            source,
            boardId: resolvedId,
          })
        }
      })
    })

    return () => {
      isUnmountedRef.current = true
    }
  }, [])


  return (
    <View style={styles.container}>
      <LeftBar
        ref={leftBarRef}
        onChangeList={handleChangeBound}
      />
      <View style={{ flex: 1 }}>
        {/* 横屏没有 Hero 卡，补一行榜单操作 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 6 }}>
          <View style={{ flex: 1 }} />
          <IOSButton
            size="small"
            variant="tinted"
            title={collected ? t('car_collected') : t('collect')}
            disabled={!meta.id}
            onPress={handleCollectBoard}
          />
          <IOSButton
            size="small"
            variant="filled"
            title={t('play_all')}
            disabled={!meta.id}
            onPress={handlePlayAll}
          />
        </View>
        <MusicList
          ref={musicListRef}
          onLoaded={handleLoaded}
        />
      </View>
    </View>
  )
}

const styles = createStyle({
  container: {
    width: '100%',
    flex: 1,
    flexDirection: 'row',
    // borderTopWidth: BorderWidths.normal,
  },
  content: {
    flex: 1,
  },
})
