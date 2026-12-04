import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export type DrawerKind = 'mylist'

/**
 * 侧栏宽度按 HIG 的常用比例，直接以 pt 计。
 * 榜单名较长，所以比 Android 版宽一些。
 */
const CONFIG = {
  mylist: { widthPercentage: 0.82, maxWidth: 340 },
} as const

/** iOS 抽屉外观：系统分组背景 + pt 宽度上限 */
export const useDrawerAppearance = (kind: DrawerKind) => {
  const { colors } = useIOSTheme()
  return {
    ...CONFIG[kind],
    backgroundColor: colors.secondaryBackground,
  }
}
