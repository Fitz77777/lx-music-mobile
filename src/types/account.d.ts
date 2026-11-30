declare namespace LX {
  namespace Account {
    type LoginMethod = 'qr' | 'password' | 'sms' | 'cookie' | 'web'

    interface Info {
      source: LX.OnlineSource
      uid?: string
      nickname?: string
      avatar?: string
      /** 原始 Cookie / Token 字符串，仅保存在本地 */
      cookie: string
      authType: LoginMethod
      loginAt: number
      updatedAt: number
    }

    interface QrStartInfo {
      key: string
      /** 二维码内容，前端用 qrcode-generator 渲染 */
      content: string
    }

    type QrStatus = 'waiting' | 'scanned' | 'success' | 'expired'

    interface QrPollInfo {
      status: QrStatus
      account?: Info
      message?: string
    }

    interface CaptchaInfo {
      token: string
      /** data:image/png;base64,... */
      image: string
    }

    interface PasswordLoginParams {
      username: string
      password: string
      captcha?: string
      captchaToken?: string
    }

    interface DailyListInfo {
      list: LX.Music.MusicInfoOnline[]
      total: number
      updatedAt: number
      title?: string
    }

    interface Api {
      source: LX.OnlineSource
      name: string
      loginMethods: LoginMethod[]
      /** 打开登录面板时默认选中的方式（不填则按 qr→password→web→cookie 的固定优先级） */
      defaultLoginMethod?: LoginMethod
      startQrLogin?: () => Promise<QrStartInfo>
      pollQrLogin?: (key: string) => Promise<QrPollInfo>
      getCaptcha?: () => Promise<CaptchaInfo>
      passwordLogin?: (params: PasswordLoginParams) => Promise<Info>
      cookieLogin?: (cookie: string) => Promise<Info>
      check: (account: Info) => Promise<Info | null>
      logout: (account: Info) => Promise<void>
      getDailyRecommend: (account: Info | null) => Promise<DailyListInfo>
    }
  }
}
