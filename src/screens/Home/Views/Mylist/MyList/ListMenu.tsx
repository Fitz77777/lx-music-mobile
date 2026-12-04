import { useRef, useImperativeHandle, forwardRef, useMemo, useState } from 'react'
import { useI18n } from '@/lang'
import IOSPopover, { type IOSPopoverItem } from '@/components/ios/Popover'
import { LIST_IDS } from '@/config/constant'
import musicSdk from '@/utils/musicSdk'
import listState from '@/store/list/state'

interface Position {
  x: number
  y: number
  w: number
  h: number
}

export interface SelectInfo {
  listInfo: LX.List.MyListInfo
  // selectedList: LX.Music.MusicInfo[]
  index: number
  // listId: string
  // single: boolean
}
const initSelectInfo = {}

const MENU_ICONS: Record<string, string> = {
  new: 'add_folder',
  rename: 'setting',
  sort: 'list-order',
  duplicateMusic: 'add-music',
  local_file: 'sd-card',
  sync: 'sync-cloud',
  import: 'download-2',
  export: 'share',
  changePosition: 'slider',
  remove: 'remove',
}


export interface ListMenuProps {
  onNew: (position: number) => void
  onRename: (listInfo: LX.List.UserListInfo) => void
  onSort: (listInfo: LX.List.MyListInfo) => void
  onDuplicateMusic: (listInfo: LX.List.MyListInfo) => void
  onImport: (listInfo: LX.List.MyListInfo, index: number) => void
  onExport: (listInfo: LX.List.MyListInfo, index: number) => void
  onSync: (listInfo: LX.List.UserListInfo) => void
  onSelectLocalFile: (listInfo: LX.List.MyListInfo, index: number) => void
  onListPosition: (listInfo: LX.List.UserListInfo, position: number) => void
  onRemove: (listInfo: LX.List.UserListInfo) => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

export default forwardRef<ListMenuType, ListMenuProps>(({
  onNew,
  onRename,
  onSort,
  onDuplicateMusic,
  onImport,
  onExport,
  onSync,
  onSelectLocalFile,
  onListPosition,
  onRemove,
}, ref) => {
  const t = useI18n()
  const selectInfoRef = useRef<SelectInfo>(initSelectInfo as SelectInfo)
  const [position, setPosition] = useState<Position | null>(null)
  const [menus, setMenus] = useState<Array<{ action: string, label: string, disabled?: boolean }>>([])
  const [visible, setVisible] = useState(false)

  useImperativeHandle(ref, () => ({
    show(selectInfo, position) {
      selectInfoRef.current = selectInfo
      handleSetMenu(selectInfo.listInfo)
      setPosition(position)
      setVisible(true)
    },
  }))

  const handleSetMenu = (listInfo: LX.List.MyListInfo) => {
    let rename = false
    let sync = false
    let remove = false
    let change_position = false
    let local_file = !listState.fetchingListStatus[listInfo.id]
    let userList: LX.List.UserListInfo
    switch (listInfo.id) {
      case LIST_IDS.DEFAULT:
      case LIST_IDS.LOVE:
        break
      default:
        userList = listInfo as LX.List.UserListInfo
        rename = true
        remove = true
        change_position = true
        // 每日推荐收藏等本地快照歌单没有可回源的在线歌单，不提供「更新」
        sync = !!(userList.source &&
          userList.sourceListId &&
          !userList.sourceListId.startsWith('recommend__') &&
          musicSdk[userList.source]?.songList)
        break
    }

    const items: Array<{ action: string, label: string, disabled?: boolean }> = [
      { action: 'new', label: t('list_create') },
      { action: 'rename', disabled: !rename, label: t('list_rename') },
      { action: 'sort', label: t('list_sort') },
      { action: 'duplicateMusic', label: t('lists__duplicate') },
      { action: 'local_file', disabled: !local_file, label: t('list_select_local_file') },
    ]
    if (sync) items.push({ action: 'sync', disabled: !local_file, label: t('list_sync') })
    items.push(
      { action: 'import', label: t('list_import') },
      { action: 'export', label: t('list_export') },
      { action: 'changePosition', disabled: !change_position, label: t('change_position') },
      { action: 'remove', disabled: !remove, label: t('list_remove') },
    )
    setMenus(items)
  }

  const handleMenuPress = ({ action }: typeof menus[number]) => {
    const selectInfo = selectInfoRef.current
    switch (action) {
      case 'new':
        onNew(Math.max(selectInfo.index - 1, 0))
        break
      case 'rename':
        onRename(selectInfo.listInfo as LX.List.UserListInfo)
        break
      case 'sort':
        onSort(selectInfo.listInfo)
        break
      case 'duplicateMusic':
        onDuplicateMusic(selectInfo.listInfo)
        break
      case 'import':
        onImport(selectInfo.listInfo, selectInfo.index)
        break
      case 'export':
        onExport(selectInfo.listInfo, selectInfo.index)
        break
      case 'sync':
        onSync(selectInfo.listInfo as LX.List.UserListInfo)
        break
      case 'changePosition':
        // index 是抽屉列表（含固定在前面的试听/收藏两行）里的下标，直接透传给弹窗换算
        onListPosition(selectInfo.listInfo as LX.List.UserListInfo, selectInfo.index)
        break
      case 'local_file':
        onSelectLocalFile(selectInfo.listInfo, selectInfo.index)
        break
      case 'remove':
        onRemove(selectInfo.listInfo as LX.List.UserListInfo)
        break

      default:
        break
    }
  }

  const anchorRect = useMemo(() => position
    ? { x: position.x, y: position.y, width: position.w, height: position.h }
    : null, [position])

  const items: IOSPopoverItem[] = menus.map(menu => ({
    key: menu.action,
    label: menu.label,
    icon: MENU_ICONS[menu.action],
    disabled: menu.disabled,
  }))

  return (
    <IOSPopover
      visible={visible}
      anchorRect={anchorRect}
      items={items}
      variant="context"
      minWidth={230}
      preferUp
      onSelect={key => {
        const menu = menus.find(item => item.action == key)
        if (!menu) return
        setVisible(false)
        setTimeout(() => { handleMenuPress(menu) }, 160)
      }}
      onClose={() => { setVisible(false) }}
    />
  )
})
