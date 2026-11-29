import { state } from '@/store/account/state'
import { setAccount, removeAccount } from '@/store/account/action'
import { getAccountApi } from '@/utils/musicSdk/account'
import { deduplicationList, toNewMusicInfo } from '@/utils'

const dailyCache = new Map<LX.OnlineSource, { date: string, data: LX.Account.DailyListInfo }>()

/**
 * 本地时区的日期键（YYYY-MM-DD）。
 * 每日推荐按「用户本地日期」刷新，不能用 toISOString（UTC 日期在 UTC+8 凌晨会差一天）。
 */
export const getDailyDateKey = (date = new Date()) => {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const getAccount = (source: LX.OnlineSource) => state.accounts[source]

export const saveAccount = (account: LX.Account.Info) => {
  // 重新登录 / 换账号后，当日推荐缓存立刻失效，避免看到上一个账号的内容
  dailyCache.delete(account.source)
  setAccount(account)
}

export const logoutAccount = async(source: LX.OnlineSource) => {
  const account = state.accounts[source]
  const api = getAccountApi(source)
  if (account && api) {
    try {
      await api.logout(account)
    } catch {}
  }
  removeAccount(source)
  dailyCache.delete(source)
}

/** 校验账号是否仍然有效；返回 null 表示已失效（已同时清掉本地账号） */
export const refreshAccount = async(source: LX.OnlineSource) => {
  const account = state.accounts[source]
  const api = getAccountApi(source)
  if (!account || !api) return null
  // 网络异常会抛出，交由调用方提示，不能当成「登录已过期」
  const result = await api.check(account)
  if (!result) {
    await logoutAccount(source)
    return null
  }
  setAccount(result)
  return result
}

export const getDailyRecommend = async(source: LX.OnlineSource, force = false): Promise<LX.Account.DailyListInfo> => {
  const account = state.accounts[source]
  const api = getAccountApi(source)
  if (!account) throw new Error('AUTH_REQUIRED')
  if (!api) throw new Error('SOURCE_NOT_SUPPORTED')

  const date = getDailyDateKey()
  const cached = dailyCache.get(source)
  if (!force && cached?.date == date) return cached.data

  const data = await api.getDailyRecommend(account)
  const list = deduplicationList(data.list.map(m => toNewMusicInfo(m)) as LX.Music.MusicInfoOnline[])
  const result = { ...data, list, total: list.length }
  dailyCache.set(source, { date, data: result })
  return result
}

export const clearDailyCache = (source?: LX.OnlineSource) => {
  if (source) dailyCache.delete(source)
  else dailyCache.clear()
}

export const isAuthRequiredError = (error: unknown) => {
  return error instanceof Error && error.message == 'AUTH_REQUIRED'
}
