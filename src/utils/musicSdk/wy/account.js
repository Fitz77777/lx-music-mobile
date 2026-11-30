import { httpFetch } from '../../request'
import musicDetailApi from './musicDetail'
import { weapi } from './utils/crypto'
import { setCookie, clearCookies, getCookie } from '@/utils/nativeModules/utils'

const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36'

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
  // 登录入口先出聚合浮层，各音源声明默认选中的方式：网易云停在网页登录 tab（扫码被风控拦截）
  defaultLoginMethod: 'web',

  async startQrLogin() {
    const { body, statusCode } = await httpFetch('https://music.163.com/weapi/login/qrcode/unikey', {
      method: 'post',
      headers: {
        'User-Agent': USER_AGENT,
        Referer: 'https://music.163.com/',
        Origin: 'https://music.163.com/',
      },
      form: weapi({ type: 1 }),
    }).promise
    const unikey = body?.unikey ?? body?.data?.unikey
    if (statusCode != 200 || body.code != 200 || !unikey) throw new Error('获取网易云二维码失败')
    return {
      key: unikey,
      content: `https://music.163.com/login?codekey=${unikey}`,
    }
  },

  async pollQrLogin(key) {
    const { body, headers, statusCode } = await httpFetch('https://music.163.com/weapi/login/qrcode/client/login', {
      method: 'post',
      headers: {
        'User-Agent': USER_AGENT,
        Referer: 'https://music.163.com/',
        Origin: 'https://music.163.com/',
      },
      form: weapi({ key, type: 1 }),
    }).promise
    if (statusCode != 200) throw new Error('网易云扫码状态获取失败')
    switch (body.code) {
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
        throw new Error(body.message ?? '网易云扫码登录失败')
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
