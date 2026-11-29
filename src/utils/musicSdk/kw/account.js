import { httpFetch } from '../../request'
import songList from './songList'

const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36'
const REFERER = 'https://www.kuwo.cn/'
const OFFICIAL_DAILY_PLAYLIST_ID = '1082685104'

const pickCookie = (rawCookie, name) => {
  const match = new RegExp(`${name}=([^;,\\s]+)`).exec(rawCookie ?? '')
  return match?.[1] ?? ''
}

const decode = value => {
  if (typeof value != 'string' || !value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

const buildCookie = cookies => {
  return Object.entries(cookies ?? {})
    .filter(([, value]) => value != null && String(value) != '')
    .map(([name, value]) => `${name}=${String(value)}`)
    .join('; ')
}

const loginErrorMessage = (code, msg) => {
  // 服务端会给出更具体的原因（如「账号或密码错误，剩余 4 次机会」），优先使用
  if (typeof msg == 'string' && msg && code != -102) return msg
  switch (code) {
    case -1: return '账号或密码错误'
    case -10001: return '用户名或密码错误'
    case -102: return '图形验证码错误'
    case 1100: return '请输入正确的手机号'
    case 1107: return '短信验证码已过期'
    case 1108: return '短信验证码不正确'
    case 1157: return '操作过于频繁，请稍后再试'
    default: return '酷我登录失败'
  }
}

// 酷我 web 端接口的签名：部分接口（验证码 / 密码登录）必须带上由 Hm_Iuvt Cookie 计算的 Secret 头，
// 否则验证码永远校验失败（表现为「点登录只是刷新验证码」）
const HM_COOKIE_NAME = 'Hm_Iuvt_cdb524f42f23cer9b268564v7y735ewrq2324'

const getSetCookie = headers => {
  if (!headers) return ''
  const key = Object.keys(headers).find(k => k.toLowerCase() == 'set-cookie')
  return key ? headers[key] : ''
}

const buildSecret = value => {
  if (!value || !value.length) return ''
  const name = HM_COOKIE_NAME
  let n = ''
  for (let i = 0; i < name.length; i++) n += name.charCodeAt(i).toString()
  const offset = Math.floor(n.length / 5)
  const r = parseInt(n.charAt(offset) + n.charAt(2 * offset) + n.charAt(3 * offset) + n.charAt(4 * offset) + n.charAt(5 * offset))
  const c = Math.ceil(name.length / 2)
  const max = Math.pow(2, 31) - 1
  if (r < 2) return ''
  const salt = Math.round(1e9 * Math.random()) % 1e8
  n += salt
  while (n.length > 10) n = (parseInt(n.substring(0, 10)) + parseInt(n.substring(10, n.length))).toString()
  n = (r * n + c) % max
  let out = ''
  for (let i = 0; i < value.length; i++) {
    const code = parseInt(value.charCodeAt(i) ^ Math.floor(n / max * 255))
    out += code < 16 ? '0' + code.toString(16) : code.toString(16)
    n = (r * n + c) % max
  }
  let saltHex = salt.toString(16)
  while (saltHex.length < 8) saltHex = '0' + saltHex
  return out + saltHex
}

const hmCookieCache = { value: '', time: 0 }

/** 取（并缓存）酷我首页下发的 Hm_Iuvt Cookie，用于接口签名 */
const getHmCookie = async(force = false) => {
  if (!force && hmCookieCache.value && Date.now() - hmCookieCache.time < 10 * 60 * 1000) return hmCookieCache.value
  try {
    const { headers } = await httpFetch(REFERER, {
      headers: { 'User-Agent': USER_AGENT },
    }).promise
    const value = pickCookie(getSetCookie(headers), HM_COOKIE_NAME)
    if (value) {
      hmCookieCache.value = value
      hmCookieCache.time = Date.now()
    }
  } catch {}
  return hmCookieCache.value
}

/** 生成带签名 / 请求 id 的接口请求头 */
const buildApiHeaders = async() => {
  const value = await getHmCookie()
  if (!value) return {}
  return {
    Cookie: `${HM_COOKIE_NAME}=${value}`,
    Secret: buildSecret(value),
  }
}

const requestRcmPlaylists = async(account) => {
  const kwToken = pickCookie(account.cookie, 'kw_token')
  const userId = pickCookie(account.cookie, 'userid') || account.uid || '0'
  const sid = pickCookie(account.cookie, 'sid') || ''
  const { body, statusCode } = await httpFetch(`https://wapi.kuwo.cn/api/www/rcm/index/playlist?loginUid=${encodeURIComponent(userId)}&loginSid=${encodeURIComponent(sid)}&pn=1&rn=20`, {
    headers: {
      'User-Agent': USER_AGENT,
      Referer: REFERER,
      csrf: kwToken,
      Cookie: account.cookie,
    },
  }).promise
  // 网络/服务异常要抛出，让「刷新状态」能区分「网络失败」和「登录失效」
  if (statusCode != 200) throw new Error('酷我推荐歌单获取失败')
  if (body.code != 200) return []
  return body.data?.list ?? []
}

const accountApi = {
  source: 'kw',
  name: '酷我音乐',
  // 网页登录放在前面：Android 会默认用它（和网易云一致），iOS 仍可选密码登录
  loginMethods: ['web', 'password'],

  async getCaptcha() {
    const signHeaders = await buildApiHeaders()
    const { body, statusCode } = await httpFetch(`https://www.kuwo.cn/api/common/captcha/getcode?reqId=${Date.now()}&httpsStatus=1`, {
      headers: {
        'User-Agent': USER_AGENT,
        Referer: REFERER,
        ...signHeaders,
      },
    }).promise
    if (statusCode != 200 || body.code != 200 || !body.data?.token || !body.data?.img) {
      throw new Error('酷我验证码获取失败')
    }
    return {
      token: body.data.token,
      image: body.data.img,
    }
  },

  async passwordLogin({ username, password, captcha, captchaToken }) {
    const signHeaders = await buildApiHeaders()
    const { body, statusCode } = await httpFetch(`https://wapi.kuwo.cn/api/www/login/loginByKw?reqId=${Date.now()}&httpsStatus=1`, {
      method: 'post',
      headers: {
        'User-Agent': USER_AGENT,
        Referer: REFERER,
        ...signHeaders,
      },
      body: {
        uname: username,
        password,
        verifyCode: captcha ?? '',
        verifyCodeToken: captchaToken ?? '',
        userIp: '',
      },
    }).promise
    if (statusCode != 200 || body.code != 200) throw new Error(loginErrorMessage(body.code, body.msg))
    const cookies = body.data?.cookies ?? {}
    const cookie = buildCookie(cookies)
    if (!cookie || !pickCookie(cookie, 'kw_token')) throw new Error('酷我登录成功但未获取到 Cookie')
    const now = Date.now()
    return {
      source: 'kw',
      cookie,
      uid: String(cookies.userid ?? cookies.uid ?? ''),
      nickname: decode(cookies.uname3 ?? cookies.uname ?? cookies.nickname ?? ''),
      avatar: decode(cookies.pic3 ?? cookies.pic ?? ''),
      authType: 'password',
      loginAt: now,
      updatedAt: now,
    }
  },

  async check(account) {
    if (!account?.cookie) return null
    // 网页登录只写 userid / sid / uname3 / pic3，没有 kw_token（那是接口密码登录才有的）
    const userId = pickCookie(account.cookie, 'userid') || account.uid
    if (!userId || userId == '0') return null
    // 网络问题会抛异常；只要服务端有响应就认为登录仍有效，
    // 避免「推荐歌单为空 / 接口临时异常」把本地账号误清掉
    await requestRcmPlaylists(account)
    return {
      ...account,
      uid: String(userId),
      nickname: decode(pickCookie(account.cookie, 'uname3') || pickCookie(account.cookie, 'uname')) || account.nickname,
      avatar: decode(pickCookie(account.cookie, 'pic3') || pickCookie(account.cookie, 'pic')) || account.avatar,
      updatedAt: Date.now(),
    }
  },

  async logout() {
    // 酷我没有稳定的网页登出接口，本地清除即可
  },

  async getDailyRecommend(account) {
    if (!account?.cookie) throw new Error('AUTH_REQUIRED')

    // 优先使用账号的推荐歌单，取第一个包含“每日”的歌单；失败则回退官方每日歌单
    let targetId = OFFICIAL_DAILY_PLAYLIST_ID
    let title = '每日推荐'
    try {
      const playlists = await requestRcmPlaylists(account)
      const daily = playlists.find(item => /每日/.test(item.name ?? '')) ?? playlists[0]
      if (daily?.id) {
        targetId = String(daily.id)
        title = daily.name ? `每日推荐 · ${daily.name}` : '每日推荐'
      }
    } catch {}

    const result = await songList.getListDetail(targetId, 1)
    const list = (result.list ?? []).slice(0, 30)
    if (!list.length) throw new Error('酷我每日推荐为空')
    return {
      list,
      total: list.length,
      updatedAt: Date.now(),
      title,
    }
  },
}

export default accountApi
