import { memo, useMemo } from 'react'
import Svg, { Rect } from 'react-native-svg'
import qrcode from 'qrcode-generator'

interface Props {
  value: string
  size?: number
}

const QUIET_ZONE = 4

export default memo(({ value, size = 220 }: Props) => {
  const matrix = useMemo(() => {
    if (!value) return null
    const qr = qrcode(0, 'M')
    qr.addData(value)
    qr.make()
    const count = qr.getModuleCount()
    const rows: boolean[][] = []
    for (let row = 0; row < count; row++) {
      const cols: boolean[] = []
      for (let col = 0; col < count; col++) cols.push(qr.isDark(row, col))
      rows.push(cols)
    }
    return { count, rows }
  }, [value])

  if (!matrix) return null

  const { count, rows } = matrix
  const viewSize = count + QUIET_ZONE * 2

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${viewSize} ${viewSize}`}>
      <Rect x={0} y={0} width={viewSize} height={viewSize} fill="#fff" />
      {
        rows.map((cols, row) => cols.map((dark, col) => dark
          ? <Rect key={`${row}-${col}`} x={col + QUIET_ZONE} y={row + QUIET_ZONE} width={1} height={1} fill="#000" />
          : null))
      }
    </Svg>
  )
})
