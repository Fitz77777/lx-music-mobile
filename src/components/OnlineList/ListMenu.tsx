import { useRef, useImperativeHandle, forwardRef, useMemo, useState } from 'react'
import { useI18n } from '@/lang'
import IOSPopover, { type IOSPopoverItem } from '@/components/ios/Popover'
import { hasDislike } from '@/core/dislikeList'
import { hasMusicUrlByMusic } from '@/utils/data'

interface Position {
  x: number
  y: number
  w: number
  h: number
}

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfoOnline
  selectedList: LX.Music.MusicInfoOnline[]
  index: number
  single: boolean
}
const initSelectInfo = {}

const hasUrlCache = async(musicInfo: LX.Music.MusicInfo) => {
  return hasMusicUrlByMusic(musicInfo)
}

const MENU_ICONS: Record<string, string> = {
  play: 'play',
  playLater: 'music_time',
  toggleSource: 'list-loop',
  add: 'add-music',
  copyName: 'share',
  search: 'search-2',
  musicSourceDetail: 'album',
  removeCache: 'eraser',
  dislike: 'remove',
}
export interface ListMenuProps {
  onPlay: (selectInfo: SelectInfo) => void
  onPlayLater: (selectInfo: SelectInfo) => void
  onAdd: (selectInfo: SelectInfo) => void
  onCopyName: (selectInfo: SelectInfo) => void
  onSearch?: (selectInfo: SelectInfo) => void
  onToggleSource?: (selectInfo: SelectInfo) => void
  onMusicSourceDetail: (selectInfo: SelectInfo) => void
  onRemoveCache: (selectInfo: SelectInfo) => void
  onDislikeMusic: (selectInfo: SelectInfo) => void
  onHide?: () => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

export default forwardRef<ListMenuType, ListMenuProps>((props: ListMenuProps, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [position, setPosition] = useState<Position | null>(null)
  const selectInfoRef = useRef<SelectInfo>(initSelectInfo as SelectInfo)
  const [menus, setMenus] = useState<Array<{ action: string, label: string, disabled?: boolean }>>([])

  useImperativeHandle(ref, () => ({
    show(selectInfo, position) {
      selectInfoRef.current = selectInfo
      handleSetMenu(selectInfo.musicInfo)
      setPosition(position)
      setVisible(true)
    },
  }))

  const handleSetMenu = (musicInfo: LX.Music.MusicInfo) => {
    let has_url_cache = false
    const menu: Array<{ action: string, label: string, disabled?: boolean }> = [
      { action: 'play', label: t('play') },
      { action: 'playLater', label: t('play_later') },
      ...(props.onToggleSource ? [{ action: 'toggleSource', label: t('toggle_source') }] : []),
      // { action: 'download', label: '下载' },
      { action: 'add', label: t('add_to') },
      { action: 'copyName', label: t('copy_name') },
      ...(props.onSearch ? [{ action: 'search', label: t('nav_search') }] : []),
      { action: 'musicSourceDetail', label: t('music_source_detail') },
      { action: 'removeCache', disabled: !has_url_cache, label: t('list_remove_cache') },
      { action: 'dislike', label: t('dislike'), disabled: hasDislike(musicInfo) },
    ]
    setMenus(menu)
    void hasUrlCache(musicInfo).then((_has_url_cache) => {
      let isUpdated = false
      if (has_url_cache != _has_url_cache) {
        has_url_cache = _has_url_cache
        menu[menu.findIndex(m => m.action == 'removeCache')].disabled = !has_url_cache
        isUpdated ||= true
      }

      if (isUpdated) setMenus([...menu])
    })
  }

  const handleMenuPress = ({ action }: typeof menus[number]) => {
    const selectInfo = selectInfoRef.current
    switch (action) {
      case 'play':
        props.onPlay(selectInfo)
        break
      case 'playLater':
        props.onPlayLater(selectInfo)
        break
      case 'add':
        props.onAdd(selectInfo)
        break
      case 'copyName':
        props.onCopyName(selectInfo)
        break
      case 'search':
        props.onSearch?.(selectInfo)
        break
      case 'toggleSource':
        props.onToggleSource?.(selectInfo)
        break
      case 'musicSourceDetail':
        props.onMusicSourceDetail(selectInfo)
        // setVIsibleMusicPosition(true)
        break
      case 'removeCache':
        props.onRemoveCache(selectInfo)
        break
      case 'dislike':
        props.onDislikeMusic(selectInfo)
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
      onClose={() => {
        setVisible(false)
        props.onHide?.()
      }}
    />
  )
})
