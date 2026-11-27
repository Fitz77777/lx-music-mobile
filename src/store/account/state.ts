export interface InitState {
  accounts: Partial<Record<LX.OnlineSource, LX.Account.Info>>
  loaded: boolean
}

export const state: InitState = {
  accounts: {},
  loaded: false,
}
