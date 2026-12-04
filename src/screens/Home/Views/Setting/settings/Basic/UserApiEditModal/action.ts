import { importUserApi } from '@/core/userApi'
import { readFile } from '@/utils/fs'
import { log } from '@/utils/log'
import { toast } from '@/utils/tools'
import { httpFetch } from '@/utils/request'

const MAX_SCRIPT_SIZE = 9_000_000


export const handleImportScript = async(script: string, updateUrl = '') => {
  await importUserApi(script, updateUrl).then(() => {
    toast(global.i18n.t('user_api_import_success_tip'))
  }).catch((error: any) => {
    log.error(error.stack)
    toast(global.i18n.t('user_api_import_failed_tip', { message: error.message }), 'long')
  })
}

export const handleImportLocalFile = (path: string) => {
  // toast(global.i18n.t('setting_backup_part_import_list_tip_unzip'))
  void readFile(path).then(async script => {
    if (script == null) throw new Error('Read file failed')
    void handleImportScript(script)
  }).catch((error: any) => {
    toast(global.i18n.t('user_api_import_failed_tip', { message: error.message }), 'long')
  })
}

/** 从一段文本里提取所有 http(s) 链接（去重、按空白分隔，兼容一行一个） */
export const parseApiUrls = (text: string): string[] => {
  return [...new Set(text.split(/\s+/).map(str => str.trim()).filter(url => /^https?:\/\//i.test(url)))]
}

export interface ApiUrlImportFailed {
  url: string
  message: string
}

export interface ApiUrlImportResult {
  successCount: number
  failed: ApiUrlImportFailed[]
}

/**
 * 按链接批量导入自定义源（车机面板与手机版弹窗共用）。
 * 单个链接失败不影响其它链接，失败信息回传给调用方展示。
 * `shouldStop` 返回 true 时停止后续链接（弹窗被用户关掉）。
 */
export const importUserApiFromUrls = async(
  urls: string[],
  onProgress?: (current: number, total: number) => void,
  shouldStop?: () => boolean,
): Promise<ApiUrlImportResult> => {
  const total = urls.length
  let successCount = 0
  const failed: ApiUrlImportFailed[] = []
  let current = 0
  for (const url of urls) {
    if (shouldStop?.()) break
    current++
    onProgress?.(current, total)
    try {
      const script = await httpFetch(url).promise.then(resp => resp.body) as string
      if (script.length > MAX_SCRIPT_SIZE) throw new Error('Too large script')
      await importUserApi(script, url)
      successCount++
    } catch (err: any) {
      log.error(`import script failed: ${url}\n${err?.stack ?? err}`)
      failed.push({ url, message: err?.message ?? String(err) })
    }
  }
  return { successCount, failed }
}
