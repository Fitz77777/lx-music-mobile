import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSButton from '@/components/ios/Button'
import IOSSegmentedControl from '@/components/ios/SegmentedControl'
import IOSText from '@/components/ios/Text'
import Input from '@/components/common/Input'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import QrCode from './QrCode'
import WebLoginModal from './WebLoginModal'
import WyQrBridge from './WyQrBridge'
import { useI18n } from '@/lang'
import { toast } from '@/utils/tools'
import { getAccountApi } from '@/utils/musicSdk/account'
import { saveAccount } from '@/core/account'

interface Props {
  visible: boolean
  source: LX.OnlineSource | null
  onClose: () => void
  onLoggedIn: (account: LX.Account.Info) => void
}

const POLL_INTERVAL = 2000

// tab 顺序由各音源 loginMethods 决定（例如酷我把密码登录放前面）
const METHOD_LABEL_KEYS = {
  qr: 'account_login_qr',
  cookie: 'account_login_cookie',
  web: 'account_login_web',
  password: 'account_login_password',
} as const
type SupportedMethod = keyof typeof METHOD_LABEL_KEYS

const getErrorMessage = (err: unknown, fallback: string) => {
  return err instanceof Error && err.message ? err.message : fallback
}

export default memo(({ visible, source, onClose, onLoggedIn }: Props) => {
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const { height: windowHeight } = useWindowDimensions()
  const api = source ? getAccountApi(source) : undefined

  const [qr, setQr] = useState<LX.Account.QrStartInfo | null>(null)
  const [qrStatus, setQrStatus] = useState<LX.Account.QrStatus>('waiting')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [captchaText, setCaptchaText] = useState('')
  const [captcha, setCaptcha] = useState<LX.Account.CaptchaInfo | null>(null)
  const [method, setMethod] = useState<LX.Account.LoginMethod>('qr')
  const [cookieText, setCookieText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // 网页登录是独立的全屏 WebView，只有用户主动点「进入网页登录」时才打开，
  // 保证登录入口始终先是聚合浮层（不再默认直奔网页登录）
  const [webActive, setWebActive] = useState(false)

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const requestIdRef = useRef(0)
  const onCloseRef = useRef(onClose)
  const onLoggedInRef = useRef(onLoggedIn)
  onCloseRef.current = onClose
  onLoggedInRef.current = onLoggedIn

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }, [])

  const finishLoginRef = useRef<(account: LX.Account.Info) => void>(() => {})
  finishLoginRef.current = (account: LX.Account.Info) => {
    saveAccount(account)
    toast(t('account_login_success'))
    onLoggedInRef.current(account)
    onCloseRef.current()
  }

  const startQrLogin = useCallback(async() => {
    if (!api?.startQrLogin || !api.pollQrLogin) return
    const requestId = ++requestIdRef.current
    stopPolling()
    setLoading(true)
    setError('')
    setQr(null)
    setQrStatus('waiting')
    try {
      const info = await api.startQrLogin()
      if (requestId != requestIdRef.current) return
      setQr(info)
      const poll = async() => {
        if (requestId != requestIdRef.current) return
        try {
          const result = await api.pollQrLogin!(info.key)
          if (requestId != requestIdRef.current) return
          setQrStatus(result.status)
          if (result.status == 'success' && result.account) {
            stopPolling()
            finishLoginRef.current(result.account)
          } else if (result.status == 'expired') {
            stopPolling()
          }
        } catch (err) {
          if (requestId != requestIdRef.current) return
          setError(getErrorMessage(err, t('account_login_failed')))
          setQrStatus('expired')
          stopPolling()
        }
      }
      pollTimerRef.current = setInterval(() => { void poll() }, POLL_INTERVAL)
      void poll()
    } catch (err) {
      if (requestId != requestIdRef.current) return
      setError(getErrorMessage(err, t('account_login_failed')))
    } finally {
      if (requestId == requestIdRef.current) setLoading(false)
    }
  }, [api, stopPolling, t])

  const loadCaptcha = useCallback(async(keepError = false) => {
    if (!api?.getCaptcha) return
    if (!keepError) setError('')
    try {
      const info = await api.getCaptcha()
      setCaptcha(info)
      setCaptchaText('')
    } catch (err) {
      setError(getErrorMessage(err, t('account_login_failed')))
    }
  }, [api, t])

  const handleMethodChange = (next: LX.Account.LoginMethod) => {
    if (next == method) return
    setWebActive(false)
    setMethod(next)
    setError('')
    if (next == 'qr') void startQrLogin()
    else stopPolling()
    if (next == 'password') void loadCaptcha()
  }

  const handleCookieLogin = async() => {
    if (!api?.cookieLogin) return
    if (!cookieText.trim()) {
      setError(t('account_cookie_input_tip'))
      return
    }
    setLoading(true)
    setError('')
    try {
      const account = await api.cookieLogin(cookieText.trim())
      finishLoginRef.current(account)
    } catch (err) {
      setError(getErrorMessage(err, t('account_login_failed')))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!visible) {
      stopPolling()
      requestIdRef.current++
      return
    }
    setWebActive(false)
    setUsername('')
    setPassword('')
    setCaptchaText('')
    setCaptcha(null)
    setError('')
    setQr(null)
    setQrStatus('waiting')
    setCookieText('')
    // 各音源自己声明默认登录方式：网易云 = 网页登录（扫码被风控），酷我 = 密码登录
    const defaultMethod: LX.Account.LoginMethod = api?.defaultLoginMethod && api.loginMethods.includes(api.defaultLoginMethod)
      ? api.defaultLoginMethod
      : api?.loginMethods.includes('qr')
        ? 'qr'
        : api?.loginMethods.includes('password')
          ? 'password'
          : api?.loginMethods.includes('web')
            ? 'web'
            : 'cookie'
    setMethod(defaultMethod)
    if (defaultMethod == 'qr') void startQrLogin()
    if (defaultMethod == 'password') void loadCaptcha()
    return () => {
      stopPolling()
      // 让在途的扫码 / 验证码请求作废，避免组件卸载后继续 setState
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestIdRef.current++
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, source])

  const handlePasswordLogin = async() => {
    if (!api?.passwordLogin) return
    if (!username.trim() || !password) {
      setError(t('account_login_input_tip'))
      return
    }
    if (api.getCaptcha && !captchaText.trim()) {
      setError(t('account_captcha_input_tip'))
      return
    }
    setLoading(true)
    setError('')
    try {
      const account = await api.passwordLogin({
        username: username.trim(),
        password,
        captcha: captchaText.trim(),
        captchaToken: captcha?.token,
      })
      finishLoginRef.current(account)
    } catch (err) {
      setError(getErrorMessage(err, t('account_login_failed')))
      // 刷新验证码时要保留错误提示，否则用户只看到验证码变了、不知道失败原因
      if (api.getCaptcha) void loadCaptcha(true)
    } finally {
      setLoading(false)
    }
  }

  const qrStatusText = () => {
    switch (qrStatus) {
      case 'waiting': return t('account_qr_waiting')
      case 'scanned': return t('account_qr_scanned')
      case 'expired': return t('account_qr_expired')
      default: return ''
    }
  }

  const supportedMethods = api
    ? api.loginMethods.filter((item): item is SupportedMethod => item in METHOD_LABEL_KEYS)
    : []
  const methodIndex = Math.max(0, supportedMethods.indexOf(method as SupportedMethod))
  // 固定内容区高度：切换登录方式时面板不跳动，表单超高时在内部滚动。
  // 密码表单最高，扫码其次，Cookie / 网页登录留白即可。
  const maxContentHeight = supportedMethods.includes('password') || supportedMethods.includes('qr')
    ? 360
    : supportedMethods.includes('cookie')
      ? 300
      : 250
  const contentHeight = Math.min(Math.max(280, windowHeight * 0.62), maxContentHeight)

  // 网页登录是独立的全屏页面：只渲染它本身，避免「底部弹层 + 全屏 Modal」两层叠在一起
  if (visible && source && webActive && method == 'web' && api?.loginMethods.includes('web')) {
    const otherMethod = api.loginMethods.find(item => item != 'web')
    return (
      <WebLoginModal
        visible
        source={source}
        onClose={onClose}
        onLoggedIn={(account) => { finishLoginRef.current(account) }}
        onBack={otherMethod ? () => { handleMethodChange(otherMethod) } : undefined}
      />
    )
  }

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={onClose}
      title={source ? t('account_login_title', { name: api?.name ?? '' }) : ''}
    >
      <View style={{ height: contentHeight }}>
        {
          supportedMethods.length > 1
            ? (
                <IOSSegmentedControl
                  values={supportedMethods.map(item => t(METHOD_LABEL_KEYS[item]))}
                  selectedIndex={methodIndex}
                  onChange={index => { handleMethodChange(supportedMethods[index]) }}
                  style={styles.segments}
                />
              )
            : null
        }
        <ScrollView
          style={styles.bodyScroll}
          contentContainerStyle={[styles.content, (method == 'web' || method == 'cookie') ? styles.centeredContent : null]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >
        {
          method == 'qr' && api?.loginMethods.includes('qr')
            ? (
                <View style={styles.qrArea}>
                  <View style={styles.qrCard}>
                    {qr
                      ? <QrCode value={qr.content} size={190} />
                      : loading
                        ? <ActivityIndicator size="large" color={accent} />
                        : <IOSText variant="footnote" color="#8E8E93">{t('account_qr_expired')}</IOSText>}
                  </View>
                  <IOSText variant="subheadline" color={colors.secondaryLabel} style={styles.status}>{qrStatusText()}</IOSText>
                  {error ? <IOSText variant="footnote" color={colors.systemRed} style={styles.error}>{error}</IOSText> : null}
                  <IOSButton
                    size="small"
                    variant="tinted"
                    title={t('account_qr_refresh')}
                    onPress={() => { void startQrLogin() }}
                    style={styles.qrRefresh}
                  />
                </View>
              )
            : null
        }

        {
          method == 'cookie' && api?.loginMethods.includes('cookie')
            ? (
                <View style={styles.form}>
                  <IOSText variant="footnote" color={colors.secondaryLabel} style={styles.hint}>{t('account_cookie_tip')}</IOSText>
                  <View style={[styles.textArea, { backgroundColor: colors.fill }]}>
                    <Input
                      value={cookieText}
                      onChangeText={setCookieText}
                      placeholder={t('account_cookie_placeholder')}
                      placeholderTextColor={colors.placeholderText}
                      selectionColor={accent}
                      multiline
                      style={[styles.cookieInput, { color: colors.label }]}
                    />
                  </View>
                  {error ? <IOSText variant="footnote" color={colors.systemRed} style={styles.error}>{error}</IOSText> : null}
                  <IOSButton
                    variant="filled"
                    title={loading ? t('account_login_loading') : t('account_login_btn')}
                    disabled={loading}
                    onPress={() => { void handleCookieLogin() }}
                    style={styles.submit}
                  />
                </View>
              )
            : null
        }

        {
          method == 'web' && api?.loginMethods.includes('web')
            ? (
                <View style={styles.form}>
                  <IOSText variant="footnote" color={colors.secondaryLabel} style={styles.hint}>{t('account_web_tip')}</IOSText>
                  <IOSButton
                    variant="filled"
                    title={t('account_web_open')}
                    onPress={() => { setWebActive(true) }}
                    style={styles.submit}
                  />
                </View>
              )
            : null
        }

        {
          method == 'password' && api?.loginMethods.includes('password')
            ? (
                <View style={styles.form}>
                  <IOSText variant="footnote" color={colors.secondaryLabel} style={styles.label}>{t('account_username')}</IOSText>
                  <View style={[styles.field, { backgroundColor: colors.fill }]}>
                    <Input
                      value={username}
                      onChangeText={setUsername}
                      placeholder={t('account_username_tip')}
                      placeholderTextColor={colors.placeholderText}
                      selectionColor={accent}
                      clearBtn
                      style={[styles.input, { color: colors.label }]}
                    />
                  </View>
                  <IOSText variant="footnote" color={colors.secondaryLabel} style={styles.label}>{t('account_password')}</IOSText>
                  <View style={[styles.field, { backgroundColor: colors.fill }]}>
                    <Input
                      value={password}
                      onChangeText={setPassword}
                      placeholder={t('account_password_tip')}
                      placeholderTextColor={colors.placeholderText}
                      selectionColor={accent}
                      secureTextEntry
                      style={[styles.input, { color: colors.label }]}
                    />
                  </View>
                  {
                    api.getCaptcha
                      ? (
                          <>
                            <IOSText variant="footnote" color={colors.secondaryLabel} style={styles.label}>{t('account_captcha')}</IOSText>
                            <View style={styles.captchaRow}>
                              <View style={[styles.field, styles.captchaField, { backgroundColor: colors.fill }]}>
                                <Input
                                  value={captchaText}
                                  onChangeText={setCaptchaText}
                                  placeholder={t('account_captcha_code')}
                                  placeholderTextColor={colors.placeholderText}
                                  selectionColor={accent}
                                  clearBtn
                                  style={[styles.input, { color: colors.label }]}
                                />
                              </View>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => { void loadCaptcha() }}
                                style={[styles.captchaBox, { borderColor: colors.rowSeparator }]}
                              >
                                {captcha
                                  ? <Image source={{ uri: captcha.image }} style={styles.captchaImage} resizeMode="contain" fadeDuration={0} />
                                  : <IOSText variant="caption1" color="#8E8E93">{t('account_captcha_refresh')}</IOSText>}
                              </Pressable>
                            </View>
                          </>
                        )
                      : null
                  }
                  {error ? <IOSText variant="footnote" color={colors.systemRed} style={styles.error}>{error}</IOSText> : null}
                  <IOSButton
                    variant="filled"
                    title={loading ? t('account_login_loading') : t('account_login_btn')}
                    disabled={loading}
                    onPress={() => { void handlePasswordLogin() }}
                    style={styles.submit}
                  />
                </View>
              )
            : null
        }
        </ScrollView>
      </View>
      {/* 只有停在扫码 tab 时才挂隐藏 WebView，避免只为看一眼登录面板就常驻一个网页进程 */}
      {source == 'wy' && method == 'qr' ? <WyQrBridge /> : null}
    </IOSBottomSheet>
  )
})

const styles = StyleSheet.create({
  bodyScroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 8,
  },
  centeredContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  segments: {
    marginBottom: 18,
  },
  qrArea: {
    alignItems: 'center',
    paddingTop: 4,
  },
  qrCard: {
    width: 214,
    height: 214,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  status: {
    marginTop: 14,
    textAlign: 'center',
  },
  error: {
    marginTop: 8,
    textAlign: 'center',
  },
  qrRefresh: {
    marginTop: 14,
  },
  form: {
    paddingTop: 2,
  },
  hint: {
    lineHeight: 19,
    marginBottom: 10,
  },
  label: {
    marginTop: 12,
    marginBottom: 6,
  },
  field: {
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  input: {
    height: 44,
    paddingHorizontal: 0,
    fontSize: 16,
  },
  textArea: {
    height: 120,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cookieInput: {
    height: 96,
    paddingHorizontal: 0,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  captchaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  captchaField: {
    flex: 1,
    minWidth: 0,
  },
  captchaBox: {
    width: 110,
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  captchaImage: {
    width: 110,
    height: 42,
  },
  submit: {
    marginTop: 16,
    alignSelf: 'stretch',
  },
})
