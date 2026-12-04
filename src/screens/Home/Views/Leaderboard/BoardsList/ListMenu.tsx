import { useMemo, useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { useI18n } from '@/lang'
import IOSPopover, { type IOSPopoverItem } from '@/components/ios/Popover'

interface Position {
  x: number
  y: number
  w: number
  h: number
}

export interface SelectInfo {
  listId: string
  name: string
  index: number
}
const initSelectInfo = {}

export interface ListMenuProps {
  onPlay: (selectInfo: SelectInfo) => void
  onCollect: (selectInfo: SelectInfo) => void
  onHideMenu: () => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

export default forwardRef<ListMenuType, ListMenuProps>((props, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [position, setPosition] = useState<Position | null>(null)
  const selectInfoRef = useRef<SelectInfo>(initSelectInfo as SelectInfo)

  useImperativeHandle(ref, () => ({
    show(selectInfo, position) {
      selectInfoRef.current = selectInfo
      setPosition(position)
      setVisible(true)
    },
  }))

  const menus = useMemo(() => {
    return [
      { action: 'play', label: t('play') },
      { action: 'collect', label: t('collect') },
    ] as const
  }, [t])

  const handleMenuPress = ({ action }: typeof menus[number]) => {
    const selectInfo = selectInfoRef.current
    switch (action) {
      case 'play':
        props.onPlay(selectInfo)
        break
      case 'collect':
        props.onCollect(selectInfo)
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
    icon: menu.action == 'play' ? 'play' : 'love',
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
        props.onHideMenu()
        setTimeout(() => { handleMenuPress(menu) }, 160)
      }}
      onClose={() => {
        setVisible(false)
        props.onHideMenu()
      }}
    />
  )
})

