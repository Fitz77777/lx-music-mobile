import { memo, useCallback, useEffect, useRef } from 'react'
import { View } from 'react-native'
import { WebView } from 'react-native-webview'

import {
  attachQrWebView,
  detachQrWebView,
  handleQrWebViewMessage,
} from '@/utils/musicSdk/wy/utils/qrBridge'
import { createStyle } from '@/utils/tools'

/**
 * 隐藏的 WebView，只用于网易云扫码登录时在 music.163.com 同源下
 * 创建 / 轮询二维码 key（OkHttp 直连会被风控判定为「设备异常」）。
 * 登录成功后 Cookie 会写进系统 CookieManager，和原生请求共用。
 */
// 必须用桌面 UA：移动 UA 会让 music.163.com 跳转到 y.music.163.com/m，
// 那边没有 /api/login/qrcode/* 接口（404）
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

export default memo(() => {
  const ref = useRef<WebView>(null)
  const attached = useRef(false)

  const handleLoadEnd = useCallback(() => {
    attached.current = true
    attachQrWebView(ref.current)
  }, [])

  useEffect(() => () => {
    if (!attached.current) return
    attached.current = false
    detachQrWebView(ref.current)
  }, [])

  return (
    <View style={styles.hidden} pointerEvents="none">
      <WebView
        ref={ref}
        source={{ uri: 'https://music.163.com/' }}
        userAgent={DESKTOP_UA}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        setSupportMultipleWindows={false}
        onLoadEnd={handleLoadEnd}
        onMessage={handleQrWebViewMessage}
        style={styles.webview}
      />
    </View>
  )
})

const styles = createStyle({
  hidden: {
    position: 'absolute',
    left: -10,
    top: -10,
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  webview: {
    width: 1,
    height: 1,
  },
})
