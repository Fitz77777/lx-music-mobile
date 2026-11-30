// 网易云扫码登录的 WebView 通道：
// 服务端会按「创建 unikey 的客户端」做风控，OkHttp 直连会返回「设备异常，操作已经拦截」，
// 而官方网页版（Chromium）创建的同款 key 可以正常扫码。
// 这里把 unikey / client/login 两个请求放进隐藏的 WebView 里发（同源 + 浏览器指纹 + 站点 Cookie）。

let webView = null
let ready = null
let resolveReady = null
let seq = 0
const pending = new Map()

const READY_TIMEOUT = 10000
const REQUEST_TIMEOUT = 15000

const ensureReady = () => {
  if (!ready) {
    ready = new Promise(resolve => {
      resolveReady = resolve
    })
  }
  return ready
}

export const attachQrWebView = ref => {
  if (!ref) return
  webView = ref
  resolveReady?.()
}

export const detachQrWebView = ref => {
  if (ref && webView && webView !== ref) return
  webView = null
  ready = null
  resolveReady = null
  for (const item of pending.values()) {
    clearTimeout(item.timer)
    item.reject(new Error('QR_WEBVIEW_CLOSED'))
  }
  pending.clear()
}

export const isQrWebViewAttached = () => !!webView

const waitForWebView = timeout => {
  if (webView) return Promise.resolve(webView)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('QR_WEBVIEW_TIMEOUT'))
    }, timeout)
    ensureReady().then(() => {
      clearTimeout(timer)
      resolve(webView)
    })
  })
}

const buildScript = (id, path, body) => `(function () {
  fetch(${JSON.stringify(path)}, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: ${JSON.stringify(body)}
  }).then(function (res) {
    return res.text().then(function (text) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ id: ${JSON.stringify(id)}, ok: true, status: res.status, url: res.url, loc: location.href, text: text }));
    });
  }).catch(function (err) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ id: ${JSON.stringify(id)}, ok: false, error: String((err && err.message) || err) }));
  });
  true;
})();`

export const handleQrWebViewMessage = event => {
  let data
  try {
    data = JSON.parse(event?.nativeEvent?.data ?? '')
  } catch {
    return
  }
  const item = pending.get(data.id)
  if (!item) return
  pending.delete(data.id)
  clearTimeout(item.timer)
  if (!data.ok) {
    item.reject(new Error(data.error || 'QR_WEBVIEW_ERROR'))
    return
  }
  item.resolve({ status: data.status, url: data.url ?? '', loc: data.loc ?? '', text: data.text ?? '' })
}

/**
 * 在 WebView（music.163.com 同源）里 POST 一个接口，返回 { status, text }
 * WebView 未就绪 / 请求超时都会 reject，调用方可以降级到原生请求
 */
export const qrWebRequest = async(path, body) => {
  const ref = await waitForWebView(READY_TIMEOUT)
  const id = ++seq
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      reject(new Error('QR_WEBVIEW_REQUEST_TIMEOUT'))
    }, REQUEST_TIMEOUT)
    pending.set(id, { resolve, reject, timer })
    try {
      ref.injectJavaScript(buildScript(id, path, body))
    } catch (err) {
      pending.delete(id)
      clearTimeout(timer)
      reject(err instanceof Error ? err : new Error(String(err)))
    }
  })
}
