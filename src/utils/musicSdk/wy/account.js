import { httpFetch } from '../../request'
import musicDetailApi from './musicDetail'
import { weapi, eapi } from './utils/crypto'
import { getWeapiClient, getEapiClient, rememberSetCookies } from './utils/device'
import { setCookie, clearCookies, getCookie } from '@/utils/nativeModules/utils'

const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36'
// 官方客户端 UA：扫码登录必须走客户端通道（eapi + type 3），否则手机确认后会被风控拒绝
const CLIENT_USER_AGENT = 'NeteaseMusic 9.0.90/5038 (iPhone; iOS 16.2; zh_CN)'
const QR_LOGIN_TYPE = 3
const QR_UNIKEY_PATH = '/api/login/qrcode/unikey'
const QR_CHECK_PATH = '/api/login/qrcode/client/login'

const getSetCookie = headers => {
  if (!headers) return ''
  const key = Object.keys(headers).find(k => k.toLowerCase() == 'set-cookie')
  return key ? headers[key] : ''
}

const pickCookie = (rawCookie, name) => {
  const match = new RegExp(`${name}=([^;,\\s]+)`).exec(rawCookie)
  return match?.[1] ?? ''
}

export const normalizeCookie = raw => {
  let cookie = (raw ?? '').trim()
  if (!cookie) return ''
  if (/^cookie\s*:/i.test(cookie)) cookie = cookie.replace(/^cookie\s*:/i, '').trim()
  if (!/MUSIC_U=/.test(cookie)) cookie = `MUSIC_U=${cookie}`
  return cookie
}

/** 网易云表示「需要登录 / 登录已失效」的业务码 */
const isAuthRequiredCode = code => code == 301 || code == -462

const buildCookieFromHeaders = headers => {
  const raw = getSetCookie(headers)
  const musicU = pickCookie(raw, 'MUSIC_U')
  if (!musicU) return ''
  const csrf = pickCookie(raw, '__csrf')
  return csrf ? `MUSIC_U=${musicU}; __csrf=${csrf}` : `MUSIC_U=${musicU}`
}

const eapiPost = async(path, payload) => {
  const { header, cookie } = await getEapiClient()
  const { body, headers, statusCode } = await httpFetch(`https://interface.music.163.com/eapi${path.slice(4)}`, {
    method: 'post',
    headers: {
      'User-Agent': CLIENT_USER_AGENT,
      Cookie: cookie,
    },
    form: eapi(path, { ...payload, e_r: false, header }),
  }).promise
  if (statusCode != 200) throw new Error('网易云扫码接口请求失败')
  await rememberSetCookies(getSetCookie(headers))
  return { body, headers }
}

const weapiPost = async(path, payload) => {
  const { cookie, csrf } = await getWeapiClient()
  const { body, headers, statusCode } = await httpFetch(`https://music.163.com/weapi${path.slice(4)}`, {
    method: 'post',
    headers: {
      'User-Agent': USER_AGENT,
      Referer: 'https://music.163.com/',
      Origin: 'https://music.163.com/',
      Cookie: cookie,
    },
    form: weapi({ ...payload, csrf_token: csrf }),
  }).promise
  if (statusCode != 200) throw new Error('网易云扫码接口请求失败')
  await rememberSetCookies(getSetCookie(headers))
  return { body, headers }
}

const pickUnikey = body => body?.unikey ?? body?.data?.unikey ?? ''

/** 优先 eapi（客户端通道），失败再降级 weapi；两者都用 type 3 */
const requestQrKey = async() => {
  try {
    const { body } = await eapiPost(QR_UNIKEY_PATH, { type: QR_LOGIN_TYPE })
    const unikey = pickUnikey(body)
    if (body?.code == 200 && unikey) return unikey
    console.log('[wy] eapi qr key failed:', body?.code, body?.message)
  } catch (err) {
    console.log('[wy] eapi qr key error:', err instanceof Error ? err.message : err)
  }
  const { body } = await weapiPost(QR_UNIKEY_PATH, { type: QR_LOGIN_TYPE })
  const unikey = pickUnikey(body)
  if (body?.code != 200 || !unikey) throw new Error('获取网易云二维码失败')
  return unikey
}

const requestQrStatus = async key => {
  try {
    const result = await eapiPost(QR_CHECK_PATH, { key, type: QR_LOGIN_TYPE })
    if (result.body?.code != null) return result
  } catch (err) {
    console.log('[wy] eapi qr check error:', err instanceof Error ? err.message : err)
  }
  return weapiPost(QR_CHECK_PATH, { key, type: QR_LOGIN_TYPE })
}

const requestAccountInfo = async cookie => {
  const normalized = normalizeCookie(cookie)
  // 先写入应用 CookieJar，避免 RN 的 OkHttp CookieJar 用旧的 NMTID 覆盖手动 Cookie 头
  await setCookie('https://music.163.com/', normalized)
  const jarCookie = await getCookie('https://music.163.com/')
  console.log('[wy] cookie jar MUSIC_U present:', /(?:^|;\s*)MUSIC_U=/.test(jarCookie ?? ''))
  const { body, statusCode } = await httpFetch('https://music.163.com/api/nuser/account/get', {
    headers: {
      'User-Agent': USER_AGENT,
      Referer: 'https://music.163.com/',
      Origin: 'https://music.163.com/',
    },
  }).promise
  if (statusCode != 200) throw new Error('网易云账号信息获取失败')
  if (isAuthRequiredCode(body.code)) throw new Error('AUTH_REQUIRED')
  if (body.code != 200) throw new Error(body.message ?? '网易云账号信息获取失败')
  if (!body.account) return null
  return {
    uid: String(body.account.id ?? body.profile?.userId ?? ''),
    nickname: body.profile?.nickname ?? '',
    avatar: body.profile?.avatarUrl ?? '',
  }
}

const accountApi = {
  source: 'wy',
  name: '网易云音乐',
  loginMethods: ['qr', 'cookie', 'web'],
  // 扫码已切到客户端通道（eapi + type 3）；网页登录仍作为更稳的备选
  defaultLoginMethod: 'web',

  async startQrLogin() {
    const unikey = await requestQrKey()
    return {
      key: unikey,
      content: `https://music.163.com/login?codekey=${unikey}`,
    }
  },

  async pollQrLogin(key) {
    const { body, headers } = await requestQrStatus(key)
    switch (body?.code) {
      case 800:
        return { status: 'expired', message: '二维码已过期' }
      case 801:
        return { status: 'waiting' }
      case 802:
        return { status: 'scanned', message: '已扫码，请在手机上确认' }
      case 803: {
        let cookie = buildCookieFromHeaders(headers)
        if (!cookie) {
          const jar = await getCookie('https://music.163.com/')
          const musicU = pickCookie(jar, 'MUSIC_U')
          if (musicU) {
            const csrf = pickCookie(jar, '__csrf')
            cookie = csrf ? `MUSIC_U=${musicU}; __csrf=${csrf}` : `MUSIC_U=${musicU}`
          }
        }
        if (!cookie) throw new Error('登录成功但未获取到 Cookie，请改用 Cookie 登录')
        const info = await requestAccountInfo(cookie)
        if (!info) throw new Error('登录状态校验失败，请改用 Cookie 登录')
        const now = Date.now()
        return {
          status: 'success',
          account: {
            source: 'wy',
            cookie,
            authType: 'qr',
            loginAt: now,
            updatedAt: now,
            ...info,
          },
        }
      }
      default:
        console.log('[wy] qr status unknown:', body?.code, body?.message)
        throw new Error(body?.message ? `${body.message}（${body.code ?? ''}）` : '网易云扫码登录失败')
    }
  },

  async cookieLogin(rawCookie) {
    const cookie = normalizeCookie(rawCookie)
    if (!cookie) throw new Error('请输入网易云 Cookie')
    let info
    try {
      info = await requestAccountInfo(cookie)
    } catch (err) {
      await clearCookies('https://music.163.com/')
      if (err instanceof Error && err.message == 'AUTH_REQUIRED') throw new Error('Cookie 无效或已过期，请重新获取')
      throw err
    }
    if (!info) {
      await clearCookies('https://music.163.com/')
      throw new Error('Cookie 无效或已过期，请重新获取')
    }
    const now = Date.now()
    return {
      source: 'wy',
      cookie,
      authType: 'cookie',
      loginAt: now,
      updatedAt: now,
      ...info,
    }
  },

  async check(account) {
    try {
      const info = await requestAccountInfo(account.cookie)
      if (!info) return null
      return { ...account, ...info, updatedAt: Date.now() }
    } catch (err) {
      // 服务端明确说没登录才算失效；网络异常继续抛给调用方提示
      if (err instanceof Error && err.message == 'AUTH_REQUIRED') return null
      throw err
    }
  },

  async logout(account) {
    try {
      await setCookie('https://music.163.com/', normalizeCookie(account.cookie))
      await httpFetch('https://music.163.com/api/logout', {
        method: 'post',
        headers: {
          'User-Agent': USER_AGENT,
          Referer: 'https://music.163.com/',
          Origin: 'https://music.163.com/',
        },
        form: {},
      }).promise
    } catch {}
    await clearCookies('https://music.163.com/')
  },

  async getDailyRecommend(account) {
    if (!account?.cookie) throw new Error('AUTH_REQUIRED')
    await setCookie('https://music.163.com/', normalizeCookie(account.cookie))
    const { body, statusCode } = await httpFetch('https://music.163.com/api/v3/discovery/recommend/songs', {
      method: 'post',
      headers: {
        'User-Agent': USER_AGENT,
        Referer: 'https://music.163.com/',
        Origin: 'https://music.163.com/',
      },
      form: {},
    }).promise
    if (statusCode != 200) throw new Error('网易云每日推荐获取失败')
    if (isAuthRequiredCode(body.code)) throw new Error('AUTH_REQUIRED')
    if (body.code != 200) throw new Error(body.message ?? '网易云每日推荐获取失败')
    const raw = body.data?.dailySongs ?? body.recommend ?? []
    if (!raw.length) throw new Error('网易云每日推荐为空')
    const { list } = await musicDetailApi.getList(raw.map(item => item.id))
    return {
      list,
      total: list.length,
      updatedAt: Date.now(),
      title: '每日推荐',
    }
  },
}

export default accountApi
