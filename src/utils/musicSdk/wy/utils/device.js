import { getData, saveData } from '@/plugins/storage'
import { storageDataPrefix } from '@/config/constant'

// 参考网易云官方 PC 客户端的设备指纹：
// 扫码登录时服务端会根据 unikey 生成方的设备信息做风控，
// 没有这些字段（纯 web + type 1）会在手机确认后拒绝签发登录态，
// 返回「请切换其他登录方式或升级新版本再试」。
const STORAGE_KEY = storageDataPrefix.wyDevice
const OS = 'pc'
const OSVER = 'Microsoft-Windows-10-Professional-build-19045-64bit'
const APPVER = '3.1.17.204416'
const VERSION_CODE = '140'
const CHANNEL = 'netease'

const hexChars = '0123456789abcdef'
const lowerChars = 'abcdefghijklmnopqrstuvwxyz'
const randomChars = (chars, length) => {
  let result = ''
  for (let i = 0; i < length; i++) result += chars[Math.floor(Math.random() * chars.length)]
  return result
}
const randomHex = length => randomChars(hexChars, length)
const randomLowercase = length => randomChars(lowerChars, length)

let device = null
let loading = null

const createDevice = () => {
  const ts = Date.now()
  // _ntes_nuid 是 32 位 hex，_ntes_nnid 是「nuid,时间戳」
  const nuid = randomHex(32)
  return {
    nuid,
    nnid: `${nuid},${ts}`,
    deviceId: randomHex(26).toUpperCase(),
    wnmcid: `${randomLowercase(6)}.${ts}.01.0`,
    nmtid: '',
    csrf: '',
  }
}

const saveDevice = async() => {
  if (!device) return
  try {
    await saveData(STORAGE_KEY, device)
  } catch (err) {
    console.log('[wy] save device failed:', err instanceof Error ? err.message : err)
  }
}

const loadDevice = async() => {
  if (device) return device
  if (!loading) {
    loading = getData(STORAGE_KEY)
      .then(saved => {
        if (saved && saved.nuid) return { ...createDevice(), ...saved }
        const created = createDevice()
        saveData(STORAGE_KEY, created).catch(err => {
          console.log('[wy] save device failed:', err instanceof Error ? err.message : err)
        })
        return created
      })
      .catch(err => {
        console.log('[wy] load device failed:', err instanceof Error ? err.message : err)
        return createDevice()
      })
      .then(dev => {
        device = dev
        loading = null
        return dev
      })
  }
  return loading
}

const pickCookie = (rawCookie, name) => {
  const match = new RegExp(`${name}=([^;,\\s]+)`).exec(rawCookie ?? '')
  return match?.[1] ?? ''
}

/** 把服务端下发的 NMTID / __csrf 记下来，后续请求要一直带着 */
export const rememberSetCookies = async rawCookie => {
  if (!rawCookie) return
  const dev = await loadDevice()
  let changed = false
  const nmtid = pickCookie(rawCookie, 'NMTID')
  if (nmtid && nmtid != dev.nmtid) {
    dev.nmtid = nmtid
    changed = true
  }
  const csrf = pickCookie(rawCookie, '__csrf')
  if (csrf && csrf != dev.csrf) {
    dev.csrf = csrf
    changed = true
  }
  if (changed) await saveDevice()
}

const buildWeapiCookie = (dev, { musicU = '', csrf = '' } = {}) => {
  const parts = [
    '__remember_me=true',
    'ntes_kaola_ad=1',
    `_ntes_nuid=${dev.nuid}`,
    `_ntes_nnid=${dev.nnid}`,
    `WNMCID=${dev.wnmcid}`,
    'WEVNSM=1.0.0',
    `osver=${OSVER}`,
    `deviceId=${dev.deviceId}`,
    `os=${OS}`,
    `channel=${CHANNEL}`,
    `appver=${APPVER}`,
  ]
  if (dev.nmtid) parts.push(`NMTID=${dev.nmtid}`)
  if (musicU) parts.push(`MUSIC_U=${musicU}`)
  const token = csrf || dev.csrf
  if (token) parts.push(`__csrf=${token}`)
  return parts.join('; ')
}

/** weapi 请求用的 Cookie 头 + 载荷里的 csrf_token */
export const getWeapiClient = async() => {
  const dev = await loadDevice()
  return {
    cookie: buildWeapiCookie(dev),
    csrf: dev.csrf,
  }
}

/** eapi 请求用的 header 对象，以及由它拼出来的 Cookie 头（官方客户端就是这样带的） */
export const getEapiClient = async() => {
  const dev = await loadDevice()
  const ts = String(Date.now())
  const header = {
    osver: OSVER,
    deviceId: dev.deviceId,
    os: OS,
    appver: APPVER,
    versioncode: VERSION_CODE,
    mobilename: '',
    buildver: ts.slice(0, 10),
    resolution: '1920x1080',
    __csrf: dev.csrf,
    channel: CHANNEL,
    requestId: `${ts}_${String(Math.floor(Math.random() * 1000)).padStart(4, '0')}`,
  }
  const cookie = Object.entries(header)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('; ')
  return { header, cookie }
}
