/**
 * iOS 顶部安全区实测值。
 *
 * `Navigation.constantsSync().statusBarHeight` 依赖 `UIApplication.statusBarFrame`，
 * 在新系统的 scene 架构下经常返回 0，导致自管安全区的推入页被状态栏压住。
 * 这里由 `<SafeAreaProbe />` 用 RN 的 SafeAreaView 实测一次，再广播给所有使用者。
 */
let measuredTop = 0
const listeners = new Set<() => void>()

export const getMeasuredSafeAreaTop = () => measuredTop

export const setMeasuredSafeAreaTop = (value: number) => {
  const next = Math.max(0, Math.round(value))
  if (next == measuredTop) return
  measuredTop = next
  listeners.forEach(listener => { listener() })
}

export const subscribeSafeAreaTop = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
