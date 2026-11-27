import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Image, View } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import Input from '@/components/common/Input'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import QrCode from './QrCode'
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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

  const loadCaptcha = useCallback(async() => {
    if (!api?.getCaptcha) return
    setError('')
    try {
      const info = await api.getCaptcha()
      setCaptcha(info)
      setCaptchaText('')
    } catch (err) {
      setError(getErrorMessage(err, t('account_login_failed')))
    }
  }, [api, t])

  useEffect(() => {
    if (!visible) {
      stopPolling()
      requestIdRef.current++
      return
    }
    setUsername('')
    setPassword('')
    setCaptchaText('')
    setCaptcha(null)
    setError('')
    setQr(null)
    setQrStatus('waiting')
    if (api?.loginMethods.includes('qr')) void startQrLogin()
    if (api?.loginMethods.includes('password')) void loadCaptcha()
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
      if (api.getCaptcha) void loadCaptcha()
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

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={onClose}
      title={source ? t('account_login_title', { name: api?.name ?? '' }) : ''}
    >
      <View style={styles.content}>
        {
          api?.loginMethods.includes('qr')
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
          api?.loginMethods.includes('password')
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
                                <Input value={captchaText} onChangeText={setCaptchaText} placeholder={t('account_captcha_tip')} clearBtn />
                              </View>
                              <Button onPress={() => { void loadCaptcha() }}>
                                {captcha
                                  ? <Image source={{ uri: captcha.image }} style={styles.captchaImage} />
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
                      <Text size={16} color={theme['c-primary-font']}>{loading ? t('account_login_loading') : t('account_login_btn')}</Text>
                    </View>
                  </Button>
                </View>
              )
            : null
        }
      </View>
    </IOSBottomSheet>
  )
})

const styles = createStyle({
  content: {
    paddingBottom: 10,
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
    marginTop: 12,
    marginBottom: 6,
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
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    justifyContent: 'center',
  },
  captchaImage: {
    width: 110,
    height: 42,
    borderRadius: 6,
  },
  captchaEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  submitBtn: {
    marginTop: 18,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
