import { saveData } from '@/plugins/storage'
import { storageDataPrefix } from '@/config/constant'
import { state } from './state'
import { event } from './event'

const accountStorageKey = storageDataPrefix.account

const save = () => {
  void saveData(accountStorageKey, state.accounts)
}

const emit = () => {
  event.accountsChanged({ ...state.accounts })
}

export const setLoaded = (loaded: boolean) => {
  state.loaded = loaded
  event.loadedChanged(loaded)
}

export const setAccounts = (accounts: Partial<Record<LX.OnlineSource, LX.Account.Info>>) => {
  state.accounts = accounts
  emit()
}

export const setAccount = (account: LX.Account.Info) => {
  state.accounts[account.source] = account
  save()
  emit()
}

export const removeAccount = (source: LX.OnlineSource) => {
  if (!state.accounts[source]) return
  delete state.accounts[source]
  save()
  emit()
}
