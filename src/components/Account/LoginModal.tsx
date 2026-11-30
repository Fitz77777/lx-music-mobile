import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Image, ScrollView, View } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import Input from '@/components/common/Input'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import QrCode from './QrCode'
import WebLoginModal from './WebLoginModal'
import WyQrBridge from './WyQrBridge'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { toast, createStyle } from '@/utils/tools'
import { getAccountApi } from '@/utils/musicSdk/account'
import { saveAccount } from '@/core/account'

interface Props {
  visible: boolean
  source: LX.OnlineSource | null
  onClose: () => void
  onLoggedIn: (account: LX.Account.Info) => void
}

const POLL_INTERVAL = 2000

const getErrorMessage = (err: unknown, fallback: string) => {
  return err instanceof Error && err.message ? err.message : fallback
}

export default memo(({ visible, source, onClose, onLoggedIn }: Props) => {
  const t = useI18n()
  const theme = useTheme()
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
      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {
          api && api.loginMethods.length > 1
            ? (
                <View style={[styles.methodTabs, { borderBottomColor: theme['c-border-background'] }]}>
                  {
                    api.loginMethods.includes('qr')
                      ? (
                          <Button
                            onPress={() => { handleMethodChange('qr') }}
                            style={[styles.methodTab, method == 'qr' ? { borderBottomColor: theme['c-primary'] } : null]}
                          >
                            <Text size={14} color={method == 'qr' ? theme['c-primary'] : theme['c-font']}>{t('account_login_qr')}</Text>
                          </Button>
                        )
                      : null
                  }
                  {
                    api.loginMethods.includes('cookie')
                      ? (
                          <Button
                            onPress={() => { handleMethodChange('cookie') }}
                            style={[styles.methodTab, method == 'cookie' ? { borderBottomColor: theme['c-primary'] } : null]}
                          >
                            <Text size={14} color={method == 'cookie' ? theme['c-primary'] : theme['c-font']}>{t('account_login_cookie')}</Text>
                          </Button>
                        )
                      : null
                  }
                  {
                    api.loginMethods.includes('web')
                      ? (
                          <Button
                            onPress={() => { handleMethodChange('web') }}
                            style={[styles.methodTab, method == 'web' ? { borderBottomColor: theme['c-primary'] } : null]}
                          >
                            <Text size={14} color={method == 'web' ? theme['c-primary'] : theme['c-font']}>{t('account_login_web')}</Text>
                          </Button>
                        )
                      : null
                  }
                  {
                    api.loginMethods.includes('password')
                      ? (
                          <Button
                            onPress={() => { handleMethodChange('password') }}
                            style={[styles.methodTab, method == 'password' ? { borderBottomColor: theme['c-primary'] } : null]}
                          >
                            <Text size={14} color={method == 'password' ? theme['c-primary'] : theme['c-font']}>{t('account_login_password')}</Text>
                          </Button>
                        )
                      : null
                  }
                </View>
              )
            : null
        }

        {
          method == 'qr' && api?.loginMethods.includes('qr')
            ? (
                <View style={styles.qrArea}>
                  {qr ? <QrCode value={qr.content} size={220} /> : null}
                  {loading && !qr ? <Text size={14}>{t('account_login_loading')}</Text> : null}
                  <Text size={15} style={styles.status}>{qrStatusText()}</Text>
                  {error ? <Text size={13} color={'#e5484d'} style={styles.status}>{error}</Text> : null}
                  <Button onPress={() => { void startQrLogin() }}>
                    <View style={[styles.btn, { borderColor: theme['c-border-background'] }]}>
                      <Text size={15}>{t('account_qr_refresh')}</Text>
                    </View>
                  </Button>
                </View>
              )
            : null
        }

        {
          method == 'cookie' && api?.loginMethods.includes('cookie')
            ? (
                <View style={styles.form}>
                  <Text size={13} color={theme['c-font-label']} style={styles.cookieTip}>{t('account_cookie_tip')}</Text>
                  <View style={[styles.cookieInputWrap, { backgroundColor: theme['c-primary-input-background'] }]}>
                    <Input
                      value={cookieText}
                      onChangeText={setCookieText}
                      placeholder={t('account_cookie_placeholder')}
                      multiline
                      style={styles.cookieInput}
                    />
                  </View>
                  {error ? <Text size={13} color={'#e5484d'} style={styles.status}>{error}</Text> : null}
                  <Button disabled={loading} onPress={() => { void handleCookieLogin() }}>
                    <View style={[styles.submitBtn, { backgroundColor: theme['c-primary'] }]}>
                      <Text size={15} color="#fff">{loading ? t('account_login_loading') : t('account_login_btn')}</Text>
                    </View>
                  </Button>
                </View>
              )
            : null
        }

        {
          method == 'web' && api?.loginMethods.includes('web')
            ? (
                <View style={styles.form}>
                  <Text size={13} color={theme['c-font-label']} style={styles.webTip}>{t('account_web_tip')}</Text>
                  <Button onPress={() => { setWebActive(true) }}>
                    <View style={[styles.submitBtn, { backgroundColor: theme['c-primary'] }]}>
                      <Text size={15} color="#fff">{t('account_web_open')}</Text>
                    </View>
                  </Button>
                </View>
              )
            : null
        }

        {
          method == 'password' && api?.loginMethods.includes('password')
            ? (
                <View style={styles.form}>
                  <Text size={14} style={styles.label}>{t('account_username')}</Text>
                  <View style={[styles.inputWrap, { backgroundColor: theme['c-primary-input-background'] }]}>
                    <Input value={username} onChangeText={setUsername} placeholder={t('account_username_tip')} clearBtn />
                  </View>
                  <Text size={14} style={styles.label}>{t('account_password')}</Text>
                  <View style={[styles.inputWrap, { backgroundColor: theme['c-primary-input-background'] }]}>
                    <Input value={password} onChangeText={setPassword} placeholder={t('account_password_tip')} secureTextEntry />
                  </View>
                  {
                    api.getCaptcha
                      ? (
                          <>
                            <Text size={14} style={styles.label}>{t('account_captcha')}</Text>
                            <View style={styles.captchaRow}>
                              <View style={[styles.captchaInput, { backgroundColor: theme['c-primary-input-background'] }]}>
                                <Input value={captchaText} onChangeText={setCaptchaText} placeholder={t('account_captcha_code')} clearBtn />
                              </View>
                              <Button onPress={() => { void loadCaptcha() }}>
                                {captcha
                                  ? <Image source={{ uri: captcha.image }} style={styles.captchaImage} resizeMode="contain" fadeDuration={0} />
                                  : <View style={[styles.captchaImage, styles.captchaEmpty, { borderColor: theme['c-border-background'] }]}>
                                      <Text size={12}>{t('account_captcha_refresh')}</Text>
                                    </View>}
                              </Button>
                            </View>
                          </>
                        )
                      : null
                  }
                  {error ? <Text size={13} color={'#e5484d'} style={styles.status}>{error}</Text> : null}
                  <Button disabled={loading} onPress={() => { void handlePasswordLogin() }}>
                    <View style={[styles.submitBtn, { backgroundColor: theme['c-primary'] }]}>
                      <Text size={15} color="#fff">{loading ? t('account_login_loading') : t('account_login_btn')}</Text>
                    </View>
                  </Button>
                </View>
              )
            : null
        }
      </ScrollView>
      {source == 'wy' ? <WyQrBridge /> : null}
    </IOSBottomSheet>
  )
})

const styles = createStyle({
  contentScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  content: {
    paddingBottom: 10,
  },
  methodTabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    borderBottomWidth: 1,
    marginBottom: 4,
  },
  methodTab: {
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  cookieTip: {
    marginTop: 10,
    lineHeight: 18,
  },
  webTip: {
    marginTop: 12,
    marginBottom: 4,
    lineHeight: 20,
  },
  cookieInputWrap: {
    marginTop: 10,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 110,
  },
  cookieInput: {
    height: 96,
    textAlignVertical: 'top',
  },
  qrArea: {
    alignItems: 'center',
    paddingTop: 10,
  },
  status: {
    marginTop: 10,
    textAlign: 'center',
  },
  btn: {
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  form: {
    paddingTop: 4,
  },
  label: {
    // 车机 / 平板竖屏的可视高度很小（约 430dp），这里压缩行距让整张表单能塞进一张卡片
    marginTop: 8,
    marginBottom: 4,
  },
  inputWrap: {
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    justifyContent: 'center',
  },
  captchaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  captchaInput: {
    flex: 1,
    minWidth: 0,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    justifyContent: 'center',
  },
  captchaImage: {
    // 酷我验证码原图是 125x40，宽度不够时 cover 会把首尾字符裁掉，导致怎么输都不对
    width: 110,
    height: 40,
    borderRadius: 6,
  },
  captchaEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  submitBtn: {
    marginTop: 12,
    height: 42,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
