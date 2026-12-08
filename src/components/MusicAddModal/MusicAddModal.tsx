import { forwardRef, useImperativeHandle, useState } from 'react'

import PickerSheet from './PickerSheet'
import { useI18n } from '@/lang'

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo | null
  listId: string
  isMove: boolean
}

export interface MusicAddModalProps {
  onAdded?: () => void
}

export interface MusicAddModalType {
  show: (info: SelectInfo) => void
}

/**
 * 「添加到歌单 / 移动到歌单」浮层（单曲）。
 * 面板本体与多选共用 PickerSheet，保证两处版式一致。
 */
export default forwardRef<MusicAddModalType, MusicAddModalProps>(({ onAdded }, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [info, setInfo] = useState<SelectInfo | null>(null)

  useImperativeHandle(ref, () => ({
    show(selectInfo) {
      setInfo(selectInfo)
      setVisible(true)
    },
  }))

  const musicInfo = info?.musicInfo ?? null
  const description = musicInfo
    ? `${musicInfo.name}${musicInfo.singer ? ` · ${musicInfo.singer}` : ''}`
    : undefined

  return (
    <PickerSheet
      visible={visible && !!musicInfo}
      title={t(info?.isMove ? 'list_move_sheet_title' : 'list_add_sheet_title')}
      description={description}
      isMove={!!info?.isMove}
      musicList={musicInfo ? [musicInfo] : []}
      sourceListId={info?.listId}
      checkMusic={musicInfo}
      onClose={() => { setVisible(false) }}
      onDone={() => { onAdded?.() }}
    />
  )
})
