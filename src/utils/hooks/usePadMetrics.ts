import useIsPad from './useIsPad'

/**
 * 平板内容页排版（原型 tablet.html）：页标题 38pt、内容内边距 24pt。
 * 手机上保持 34 / 20。
 */
export default function usePadMetrics() {
  const isPad = useIsPad()
  return isPad
    ? { pagePadding: 24, titleSize: 38 }
    : { pagePadding: 20, titleSize: 34 }
}
