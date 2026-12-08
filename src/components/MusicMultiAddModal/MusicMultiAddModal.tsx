import { forwardRef, useImperativeHandle, useState } from 'react'

import PickerSheet from '@/components/MusicAddModal/PickerSheet'
import { useI18n } from '@/lang'

export interface SelectInfo {
  selectedList: LX.Music.MusicInfo[]
  listId: string
  isMove: boolean
}

export interface MusicMultiAddModalProps {
  onAdded?: () => void
}

export interface MusicMultiAddModalType {
  show: (info: SelectInfo) => void
}

/**
 * 「添加到歌单 / 移动到歌单」浮层（多选）。
 * 与单曲版共用 PickerSheet，替代原来的居中对话框。
 */
export default forwardRef<MusicMultiAddModalType, MusicMultiAddModalProps>(({ onAdded }, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [info, setInfo] = useState<SelectInfo | null>(null)

  useImperativeHandle(ref, () => ({
    show(selectInfo) {
      setInfo(selectInfo)
      setVisible(true)
    },
  }))

  const selectedList = info?.selectedList ?? []

  return (
    <PickerSheet
      visible={visible && !!selectedList.length}
      title={t(info?.isMove ? 'list_move_sheet_title' : 'list_add_sheet_title')}
      description={t('list_select_count', { num: selectedList.length })}
      isMove={!!info?.isMove}
      musicList={selectedList}
      sourceListId={info?.listId}
      onClose={() => { setVisible(false) }}
      onDone={() => { onAdded?.() }}
    />
  )
})
