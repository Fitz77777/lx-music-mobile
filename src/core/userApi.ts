import { action, state } from '@/store/userApi'
import { addUserApi, getUserApiScript, parseUserApiScriptInfo, removeUserApi as removeUserApiFromStore, setUserApiAllowShowUpdateAlert as setUserApiAllowShowUpdateAlertFromStore, updateUserApiData } from '@/utils/data'
import settingState from '@/store/setting/state'
import { httpFetch } from '@/utils/request'
import { destroy, loadScript } from '@/utils/nativeModules/userApi'
import { log as writeLog } from '@/utils/log'


export const setUserApi = async(apiId: string) => {
  global.lx.qualityList = {}
  setUserApiStatus(false, 'initing')

  const target = state.list.find(api => api.id === apiId)
  if (!target) throw new Error('api not found')
  const script = await getUserApiScript(target.id)
  loadScript({ ...target, script })
}

export const destroyUserApi = () => {
  destroy()
}


export const setUserApiStatus: typeof action['setStatus'] = (status, message) => {
  action.setStatus(status, message)
}

export const setUserApiList: typeof action['setUserApiList'] = (list) => {
  action.setUserApiList(list)
}

export const importUserApi = async(script: string, updateUrl = '') => {
  const info = await addUserApi(script, updateUrl)
  action.addUserApi(info)
}

/** 修改自定义源的更新地址（仅本地记录，不重新导入） */
export const setUserApiUpdateUrl = async(id: string, updateUrl: string) => {
  const target = state.list.find(api => api.id == id)
  if (!target) return
  const next: LX.UserApi.UserApiInfo = { ...target, updateUrl: updateUrl.trim() || undefined }
  if (!await updateUserApiData(next)) return
  action.updateUserApi(next)
}

/** 按保存的 URL 重新拉取脚本并更新已有源 */
export const refreshUserApi = async(id: string) => {
  const target = state.list.find(api => api.id == id)
  if (!target?.updateUrl) throw new Error('missing update url')
  const script = await httpFetch(target.updateUrl).promise.then(resp => resp.body) as string
  const info = parseUserApiScriptInfo(script)
  const next: LX.UserApi.UserApiInfo = { ...target, ...info, updateUrl: target.updateUrl }
  if (!await updateUserApiData(next, script)) throw new Error('api not found')
  action.updateUserApi(next, script)
  if (settingState.setting['common.apiSource'] == id) await setUserApi(id)
}

export const removeUserApi = async(ids: string[]) => {
  const list = await removeUserApiFromStore(ids)
  action.removeUserApi(ids)
  return list
}

export const setUserApiAllowShowUpdateAlert = async(id: string, enable: boolean) => {
  await setUserApiAllowShowUpdateAlertFromStore(id, enable)
  action.setUserApiAllowShowUpdateAlert(id, enable)
}

export const log = {
  r_info(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    writeLog.info(...params)
  },
  r_warn(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    writeLog.warn(...params)
  },
  r_error(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    writeLog.error(...params)
  },
  log(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.info(...params)
  },
  info(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.info(...params)
  },
  warn(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.warn(...params)
  },
  error(...params: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.error(...params)
  },
}
