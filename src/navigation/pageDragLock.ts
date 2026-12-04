/**
 * 页面下拉/横滑关闭手势的全局锁。
 * 底部弹层（播放列表、菜单等）开着时，弹层里的列表滚动不应该被页面收起手势抢走。
 */
let lockCount = 0

/** 获取一把锁，返回释放函数（可重复调用） */
export const acquirePageDragLock = () => {
  lockCount++
  let released = false
  return () => {
    if (released) return
    released = true
    lockCount = Math.max(0, lockCount - 1)
  }
}

export const isPageDragLocked = () => lockCount > 0
