import { getData } from '@/plugins/storage'
import { storageDataPrefix } from '@/config/constant'
import { setAccounts, setLoaded } from './action'

export * as action from './action'
export * from './state'
export * from './hook'

/** 从本地存储加载账号，App 启动时调用一次 */
export const initAccounts = async() => {
  try {
    const accounts = await getData<Partial<Record<LX.OnlineSource, LX.Account.Info>>>(storageDataPrefix.account)
    if (accounts && typeof accounts == 'object') setAccounts(accounts)
  } catch (err: any) {
    console.log('initAccounts error:', err?.message)
  } finally {
    setLoaded(true)
  }
}
