import Event from '@/event/Event'

class AccountEvent extends Event {
  accountsChanged(accounts: Partial<Record<LX.OnlineSource, LX.Account.Info>>) {
    this.emit('accountsChanged', accounts)
  }

  loadedChanged(loaded: boolean) {
    this.emit('loadedChanged', loaded)
  }
}

type EventMethods = Omit<EventType, keyof Event>

declare class EventType extends AccountEvent {
  on<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
  off<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
}

type AccountEventTypes = Omit<EventType, keyof Omit<Event, 'on' | 'off'>>

export const event: AccountEventTypes = new AccountEvent()
