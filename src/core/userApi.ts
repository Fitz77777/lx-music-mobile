import { action, state } from '@/store/userApi'
import { addUserApi, getUserApiScript, parseUserApiScriptInfo, removeUserApi as removeUserApiFromStore, setUserApiAllowShowUpdateAlert as setUserApiAllowShowUpdateAlertFromStore, updateUserApiData } from '@/utils/data'
import settingState from '@/store/setting/state'
import { httpFetch } from '@/utils/request'
import { destroy, loadScript } from '@/utils/nativeModules/userApi'
import { log as writeLog } from '@/utils/log'

/** 自定义源数量上限（导入、本地文件导入、刷新都走这里） */
export const MAX_USER_API_NUM = 20
/** 单个自定义源脚本大小上限 */
export const MAX_SCRIPT_SIZE = 9_000_000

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
  if (state.list.length >= MAX_USER_API_NUM) throw new Error(global.i18n.t('user_api_max_tip'))
  const info = await addUserApi(script, updateUrl)
  action.addUserApi(info)
}

/**
 * 初始化成功后把脚本声明的 sources 写回列表。
 * 音源管理页用它显示「N 个音源」；未运行过的源没有这份数据，数量行不显示。
 */
export const setUserApiSources = async(id: string, sources: LX.UserApi.UserApiSources) => {
  const target = state.list.find(api => api.id == id)
  if (!target) return
  const signature = (data?: Partial<LX.UserApi.UserApiSources>) => Object.entries(data ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, item]) => `${key}:${item?.actions?.join(',') ?? ''}:${item?.qualitys?.join(',') ?? ''}`)
    .join('|')
  if (signature(target.sources) == signature(sources)) return
  const next: LX.UserApi.UserApiInfo = { ...target, sources }
  if (!await updateUserApiData(next)) return
  action.updateUserApi(next)
}

/** 修改自定义源的更新地址（仅本地记录，不重新导入） */
export const setUserApiUpdateUrl = async(id: string, updateUrl: string): Promise<boolean> => {
  const target = state.list.find(api => api.id == id)
  if (!target) return false
  const next: LX.UserApi.UserApiInfo = { ...target, updateUrl: updateUrl.trim() || undefined }
  if (!await updateUserApiData(next)) return false
  action.updateUserApi(next)
  return true
}

/**
 * 重新加载自定义源，并等待原生脚本初始化结束。
 * 刷新当前正在使用的源时，其它请求会通过 apiInitPromise 等待，不会拿到旧的
 * qualityList / apis；初始化失败时返回 false，由调用方决定是否回滚。
 */
const reloadUserApi = async(id: string): Promise<boolean> => {
  const init = global.lx.apiInitPromise
  if (init[1]) {
    init[0] = new Promise(resolve => {
      init[1] = false
      init[2] = (result: boolean) => {
        init[1] = true
        resolve(result)
      }
    })
  }
  try {
    await setUserApi(id)
  } catch (err) {
    console.log(err)
    if (!init[1]) init[2](false)
    return false
  }
  // 脚本一直不回调 init 时不能无限等待，也不能让播放请求一直挂在 apiInitPromise 上
  const pending = init[0]
  return new Promise<boolean>(resolve => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      if (!init[1]) init[2](false)
      resolve(false)
    }, 15000)
    void pending.then(ok => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(ok)
    })
  })
}

/** 按保存的 URL 重新拉取脚本并更新已有源；新脚本初始化失败会恢复旧版本 */
export const refreshUserApi = async(id: string) => {
  const target = state.list.find(api => api.id == id)
  if (!target?.updateUrl) throw new Error('missing update url')
  const resp = await httpFetch(target.updateUrl).promise
  if (resp.statusCode != null && (resp.statusCode < 200 || resp.statusCode >= 300)) {
    throw new Error(resp.statusMessage || String(resp.statusCode))
  }
  const script = resp.body as string
  if (typeof script != 'string' || !script) throw new Error('empty script')
  if (script.length > MAX_SCRIPT_SIZE) throw new Error(global.i18n.t('user_api_add_failed_tip'))
  const info = parseUserApiScriptInfo(script)
  const oldScript = await getUserApiScript(target.id)
  const next: LX.UserApi.UserApiInfo = { ...target, ...info, updateUrl: target.updateUrl }
  if (!await updateUserApiData(next, script)) throw new Error('api not found')
  action.updateUserApi(next, script)
  if (settingState.setting['common.apiSource'] != id) return
  if (await reloadUserApi(id)) return
  // 新脚本初始化失败：恢复旧脚本与旧信息，避免用户的可用源被覆盖
  if (oldScript) {
    await updateUserApiData(target, oldScript)
    action.updateUserApi(target, oldScript)
    await reloadUserApi(id)
  }
  throw new Error(global.i18n.t('source_manage_refresh_invalid'))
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
