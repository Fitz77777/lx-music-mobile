import { useEffect, useState } from 'react'
import { state, type InitState } from './state'
import { event } from './event'

export const useAccounts = () => {
  const [value, update] = useState(state.accounts)

  useEffect(() => {
    event.on('accountsChanged', update)
    return () => {
      event.off('accountsChanged', update)
    }
  }, [])

  return value
}

export const useAccount = (source: LX.OnlineSource) => {
  const accounts = useAccounts()
  return accounts[source]
}

export const useAccountsLoaded = () => {
  const [value, update] = useState(state.loaded)

  useEffect(() => {
    if (state.loaded) {
      update(true)
      return
    }
    event.on('loadedChanged', update)
    return () => {
      event.off('loadedChanged', update)
    }
  }, [])

  return value
}

export type { InitState }
