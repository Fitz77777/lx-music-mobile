/**
 * 平板歌单网格排版（歌单广场与推荐页共用，保证同样的区域宽度下列数一致）。
 *
 * 规则：最小列宽 130、列间距 14、左右各留 16（原型 minmax(150px,1fr)，上限 6 列）。
 */
export const PAD_GRID_MIN_WIDTH = 130
export const PAD_GRID_GAP = 14
export const PAD_GRID_PADDING = 16
export const PAD_GRID_MAX_COLUMNS = 6

export interface PadGridLayout {
  num: number
  width: number
}

export const getPadGridLayout = (width: number): PadGridLayout => {
  if (width <= 0) return { num: 2, width: 0 }
  let num = Math.floor(width / (PAD_GRID_MIN_WIDTH + PAD_GRID_GAP))
  if (num > PAD_GRID_MAX_COLUMNS) num = PAD_GRID_MAX_COLUMNS
  if (num < 2) num = 2
  return {
    num,
    width: (width - PAD_GRID_PADDING * 2 - PAD_GRID_GAP * (num - 1)) / num,
  }
}
