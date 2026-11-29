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

const loginErrorMessage = code => {
  switch (code) {
    case -10001: return '用户名或密码错误'
    case -102: return '图形验证码错误'
    case 1100: return '请输入正确的手机号'
    case 1107: return '短信验证码已过期'
    case 1108: return '短信验证码不正确'
    case 1157: return '操作过于频繁，请稍后再试'
    default: return '酷我登录失败'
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
    const { body, statusCode } = await httpFetch('https://www.kuwo.cn/api/common/captcha/getcode', {
      headers: {
        'User-Agent': USER_AGENT,
        Referer: REFERER,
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
    const { body, statusCode } = await httpFetch('https://wapi.kuwo.cn/api/www/login/loginByKw', {
      method: 'post',
      headers: {
        'User-Agent': USER_AGENT,
        Referer: REFERER,
      },
      body: {
        uname: username,
        password,
        verifyCode: captcha ?? '',
        verifyCodeToken: captchaToken ?? '',
        userIp: '',
      },
    }).promise
    if (statusCode != 200 || body.code != 200) throw new Error(loginErrorMessage(body.code))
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
