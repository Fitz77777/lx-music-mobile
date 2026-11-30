import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, View } from 'react-native'
import { WebView } from 'react-native-webview'

import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { getCookie } from '@/utils/nativeModules/utils'
import { getAccountApi } from '@/utils/musicSdk/account'
import { getIOSStatusBarHeight } from '@/theme/ios/insets'
import { createStyle } from '@/utils/tools'

interface Props {
  visible: boolean
  source: LX.OnlineSource
  onClose: () => void
  onLoggedIn: (account: LX.Account.Info) => void
  /** 返回「其他登录方式」，不传表示只能关闭 */
  onBack?: () => void
}

const CHECK_INTERVAL = 1500

/** 各音源的网页登录配置：登录页地址、要读取 Cookie 的域、判定已登录的规则 */
// 酷我移动版站点没有登录入口，必须用桌面 UA 打开桌面站点（登录是首页的弹窗）
const DESKTOP_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const LOGIN_CONFIGS: Partial<Record<LX.OnlineSource, {
  url: string
  cookieUrls: string[]
  isLoggedIn: (cookie: string) => boolean
  /** 需要指定 UA 时使用（酷我必须用桌面 UA 才有登录入口） */
  userAgent?: string
  /**
   * 载入后自动点击的选择器（酷我的登录是首页顶部的弹窗，桌面站布局在手机宽度下
   * 会被横向裁切，直接点开弹窗省得用户横向拖动找「登录」）
   */
  autoOpenSelector?: string
  /** 弹窗打开后把它挪到可视区域内并居中（酷我桌面站弹窗会跑到可视区域外） */
  centerModal?: boolean
}>> = {
  wy: {
    // 参考官方 App 的网页登录页，移动端布局，扫码/验证码/风控验证都能在页面内完成
    url: 'https://y.music.163.com/m/login',
    cookieUrls: ['https://music.163.com/', 'https://y.music.163.com/'],
    isLoggedIn: cookie => /(?:^|;\s*)MUSIC_U=([^;]+)/.test(cookie),
  },
  kw: {
    // 酷我没有独立登录页，登录是首页的弹窗；成功后写入 userid / sid / uname3 等
    url: 'https://www.kuwo.cn/',
    cookieUrls: ['https://www.kuwo.cn/'],
    isLoggedIn: cookie => {
      const match = /(?:^|;\s*)userid=([^;]+)/.exec(cookie)
      return !!match && match[1] != '0'
    },
    userAgent: DESKTOP_UA,
    autoOpenSelector: '.reg_text',
    // 桌面站的登录弹窗按 1000px 的布局宽度定位，手机 WebView 只能看到左侧一小块，
    // 弹窗会跑到屏幕外面，这里按可视区域重新摆放
    centerModal: true,
  },
}

// 页面是 Vue 渲染的，DOM 可能晚于 load 事件出现，这里轮询等到出现为止
const buildAutoOpenScript = (selector: string, centerModal?: boolean) => `(function () {
  var tries = 0
  var centered = false
  function center () {
    if (centered) return
    var modal = document.querySelector('.reg_login')
    if (!modal) return
    var vw = document.documentElement.clientWidth
    var vh = document.documentElement.clientHeight
    if (!vw || !vh) return
    var set = function (el, prop, value) { el.style.setProperty(prop, value, 'important') }
    set(modal, 'position', 'fixed')
    set(modal, 'left', '0')
    set(modal, 'top', '0')
    set(modal, 'width', vw + 'px')
    set(modal, 'height', vh + 'px')
    set(modal, 'display', 'flex')
    set(modal, 'align-items', 'center')
    set(modal, 'justify-content', 'center')
    var inner = modal.querySelector('.inner')
    if (inner) {
      set(inner, 'position', 'static')
      set(inner, 'left', 'auto')
      set(inner, 'top', 'auto')
      set(inner, 'transform', 'none')
      set(inner, 'margin', '0')
    }
    centered = true
  }
  if (${centerModal ? 'true' : 'false'}) window.addEventListener('resize', function () { centered = false; center() })
  var timer = setInterval(function () {
    tries++
    if (${centerModal ? 'true' : 'false'}) center()
    if (centered) { clearInterval(timer); return }
    var trigger = document.querySelector('${selector}')
    if (trigger) trigger.click()
    else if (tries > 40) clearInterval(timer)
  }, 400)
})(); true;`

const readCookie = async(cookieUrls: string[]) => {
  const list = await Promise.all(cookieUrls.map(async url => getCookie(url)))
  // 两个域可能返回同一批 Cookie，按 name 去重后再拼成请求头
  const merged = new Map<string, string>()
  for (const item of list) {
    if (!item) continue
    for (const pair of item.split(';')) {
      const idx = pair.indexOf('=')
      if (idx <= 0) continue
      const name = pair.slice(0, idx).trim()
      const value = pair.slice(idx + 1).trim()
      if (!name || !value || merged.has(name)) continue
      merged.set(name, value)
    }
  }
  return Array.from(merged, ([name, value]) => `${name}=${value}`).join('; ')
}

export default memo(({ visible, source, onClose, onLoggedIn, onBack }: Props) => {
  const t = useI18n()
  const theme = useTheme()
  const api = getAccountApi(source)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const checkingRef = useRef(false)
  const doneRef = useRef(false)
  const checkIdRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // 父组件传入的 onClose / onLoggedIn 每次渲染都是新函数，直接写进 effect 依赖会导致
  // 每次父组件重渲染都重建定时器、把状态打回「加载中」。用 ref 保存最新实现即可。
  const checkLoginRef = useRef<() => Promise<void>>(async() => {})

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const config = LOGIN_CONFIGS[source]

  const checkLogin = useCallback(async() => {
    if (!config || checkingRef.current || doneRef.current) return
    const jar = await readCookie(config.cookieUrls)
    if (!config.isLoggedIn(jar)) return
    const checkId = ++checkIdRef.current
    checkingRef.current = true
    setChecking(true)
    setError('')
    try {
      const now = Date.now()
      const account = await api?.check({
        source,
        cookie: jar,
        authType: 'web',
        loginAt: now,
        updatedAt: now,
      })
      if (checkId != checkIdRef.current) return
      if (account) {
        doneRef.current = true
        stopTimer()
        onLoggedIn(account)
        onClose()
      } else {
        setError(t('account_web_failed'))
      }
    } catch (err) {
      if (checkId != checkIdRef.current) return
      setError(err instanceof Error && err.message ? err.message : t('account_web_failed'))
    } finally {
      if (checkId == checkIdRef.current) {
        checkingRef.current = false
        setChecking(false)
      }
    }
  }, [api, config, onClose, onLoggedIn, source, stopTimer, t])

  checkLoginRef.current = checkLogin

  useEffect(() => {
    if (!config) {
      setError(t('account_web_unsupported'))
      return
    }
    if (!visible) {
      stopTimer()
      setError('')
      setChecking(false)
      setLoading(true)
      checkingRef.current = false
      doneRef.current = false
      checkIdRef.current++
      return
    }
    setError('')
    setChecking(false)
    setLoading(true)
    checkingRef.current = false
    doneRef.current = false
    checkIdRef.current++
    timerRef.current = setInterval(() => { void checkLoginRef.current() }, CHECK_INTERVAL)
    return () => {
      stopTimer()
      // eslint-disable-next-line react-hooks/exhaustive-deps
      checkIdRef.current++
    }
  }, [config, stopTimer, t, visible])

  const handleError = useCallback((description: string) => {
    setLoading(false)
    setError(t('account_web_load_failed', { msg: description }))
  }, [t])

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, {
        backgroundColor: theme['c-main-background'],
        // iOS 全屏 Modal 会盖住状态栏，标题和关闭按钮需要避开
        paddingTop: Platform.OS == 'ios' ? getIOSStatusBarHeight() : 0,
      }]}>
        <View style={[styles.header, { borderBottomColor: theme['c-border-background'] }]}>
          <Text size={16} style={styles.headerTitle}>{t('account_login_web')}</Text>
          <View style={styles.headerRight}>
            {onBack
              ? (
                  <Pressable onPress={onBack} style={styles.closeBtn}>
                    <Text size={14} color={theme['c-font-label']}>{t('account_web_back_other')}</Text>
                  </Pressable>
                )
              : null}
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text size={15} color={theme['c-primary']}>{t('account_web_close')}</Text>
            </Pressable>
          </View>
        </View>
        <Text size={12} color={theme['c-font-label']} style={styles.tip}>{t('account_web_tip')}</Text>
        {error ? <Text size={13} color="#e5484d" style={styles.error}>{error}</Text> : null}
        <View style={styles.webWrap}>
          <WebView
            key={source}
            source={{ uri: config?.url ?? '' }}
            userAgent={config?.userAgent}
            injectedJavaScript={config?.autoOpenSelector ? buildAutoOpenScript(config.autoOpenSelector, config.centerModal) : undefined}
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            javaScriptEnabled
            domStorageEnabled
            setSupportMultipleWindows={false}
            onLoadStart={() => { setLoading(true) }}
            onLoadEnd={() => { setLoading(false) }}
            onError={({ nativeEvent }) => { handleError(nativeEvent.description) }}
            onHttpError={({ nativeEvent }) => { handleError(`HTTP ${nativeEvent.statusCode}`) }}
            onRenderProcessGone={() => { handleError('render process gone') }}
            style={styles.webview}
          />
          {loading && !error
            ? (
                <View style={styles.loading}>
                  <ActivityIndicator color={theme['c-primary']} />
                </View>
              )
            : null}
          {checking
            ? (
                <View style={styles.loading}>
                  <ActivityIndicator color={theme['c-primary']} />
                  <Text size={13} style={styles.checkingText}>{t('account_web_checking')}</Text>
                </View>
              )
            : null}
        </View>
      </View>
    </Modal>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 6,
  },
  tip: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  error: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  webWrap: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loading: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.86)',
  },
  checkingText: {
    marginTop: 8,
  },
})
