import { state } from '@/store/account/state'
import { setAccount, removeAccount } from '@/store/account/action'
import { getAccountApi } from '@/utils/musicSdk/account'
import { deduplicationList, toNewMusicInfo } from '@/utils'

const dailyCache = new Map<LX.OnlineSource, { date: string, data: LX.Account.DailyListInfo }>()

const today = () => new Date().toISOString().slice(0, 10)

export const getAccount = (source: LX.OnlineSource) => state.accounts[source]

export const saveAccount = (account: LX.Account.Info) => {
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

/** 校验账号是否仍然有效；返回 null 表示已失效 */
export const refreshAccount = async(source: LX.OnlineSource) => {
  const account = state.accounts[source]
  const api = getAccountApi(source)
  if (!account || !api) return null
  const result = await api.check(account)
  if (!result) return null
  setAccount(result)
  return result
}

export const getDailyRecommend = async(source: LX.OnlineSource, force = false): Promise<LX.Account.DailyListInfo> => {
  const account = state.accounts[source]
  const api = getAccountApi(source)
  if (!account) throw new Error('AUTH_REQUIRED')
  if (!api) throw new Error('SOURCE_NOT_SUPPORTED')

  const date = today()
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
