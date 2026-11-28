import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import { View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import { createStyle, tipDialog } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { state } from '@/store/userApi'
import { importUserApiFromUrls, parseApiUrls } from './action'

const MAX_SOURCE_NUM = 20

interface UrlInputType {
  setText: (text: string) => void
  getText: () => string
  focus: () => void
}
const UrlInput = forwardRef<UrlInputType, {}>((props, ref) => {
  const theme = useTheme()
  const [text, setText] = useState('')
  const [placeholder, setPlaceholder] = useState(global.i18n.t('user_api_btn_import_online_input_tip'))
  const inputRef = useRef<InputType>(null)

  useImperativeHandle(ref, () => ({
    getText() {
      return text.trim()
    },
    setText(text: string) {
      setText(text)
      setPlaceholder(global.i18n.t('user_api_btn_import_online_input_tip'))
    },
    focus() {
      inputRef.current?.focus()
      setTimeout(() => {
        inputRef.current?.focus()
      }, 300)
    },
  }))

  return (
    <Input
      ref={inputRef}
      multiline
      placeholder={placeholder}
      value={text}
      onChangeText={setText}
      style={{ ...styles.input, backgroundColor: theme['c-primary-input-background'], color: theme['c-font'] }}
    />
  )
})


export interface ScriptImportOnlineType {
  show: () => void
}


export default forwardRef<ScriptImportOnlineType, {}>((props, ref) => {
  const t = useI18n()
  const alertRef = useRef<ConfirmAlertType>(null)
  const urlInputRef = useRef<UrlInputType>(null)
  const [visible, setVisible] = useState(false)
  // 组件可能已卸载，异步导入结束后用它判断是否还需要更新界面
  const visibleRef = useRef(false)
  const [btn, setBtn] = useState({ disabled: false, text: t('user_api_btn_import_online_input_confirm') })

  const handleShow = () => {
    visibleRef.current = true
    alertRef.current?.setVisible(true)
    setBtn({ disabled: false, text: t('user_api_btn_import_online_input_confirm') })
    requestAnimationFrame(() => {
      urlInputRef.current?.setText('')
    })
  }
  useImperativeHandle(ref, () => ({
    show() {
      if (visible) handleShow()
      else {
        setVisible(true)
        requestAnimationFrame(() => {
          handleShow()
        })
      }
    },
  }))

  const handleHide = () => {
    // 只记录关闭状态，弹窗仍挂载，下次 show() 直接复用
    visibleRef.current = false
  }

  const handleBatch = async(urls: string[]) => {
    try {
      return await importUserApiFromUrls(
        urls,
        (current, total) => {
          setBtn({ disabled: true, text: t('user_api_btn_import_online_input_loading', { current, total }) })
        },
        // 弹窗被关闭后停止导入剩余链接
        () => !visibleRef.current,
      )
    } finally {
      // 无论成功、失败还是中途关闭弹窗，都要把按钮状态恢复
      setBtn({ disabled: false, text: t('user_api_btn_import_online_input_confirm') })
    }
  }

  const handleImport = async() => {
    let text = urlInputRef.current?.getText() ?? ''
    const urls = parseApiUrls(text)
    if (!urls.length) {
      void tipDialog({ message: t('user_api_btn_import_online_empty_tip'), btnText: t('ok') })
      return
    }
    const successExists = urls.length + state.list.length > MAX_SOURCE_NUM
    if (successExists) {
      void tipDialog({ message: t('user_api_max_tip'), btnText: t('ok') })
      return
    }
    const { successCount, failed } = await handleBatch(urls)
    // 导入过程中用户关掉了弹窗，不再弹结果打扰
    if (!visibleRef.current) return

    // 失败的链接保留在输入框内，点击「导入」即可重试
    if (failed.length) {
      urlInputRef.current?.setText(failed.map(item => item.url).join('\n'))
    } else {
      urlInputRef.current?.setText('')
      alertRef.current?.setVisible(false)
      return
    }
    void tipDialog({
      message: t('user_api_btn_import_online_summary', { n: successCount, m: failed.length }) + '\n' + failed.map(item => `${item.url}：${item.message}`).join('\n'),
      btnText: t('ok'),
    })
  }

  return (
    visible
      ? <ConfirmAlert
          ref={alertRef}
          onHide={handleHide}
          onConfirm={handleImport}
          disabledConfirm={btn.disabled}
          // 输入框里有待导入的链接，点背景不关闭，避免误触丢失内容；
          // 取消 / 返回键随时可用（导入会在后台继续并静默结束）
          bgHide={false}
          confirmText={btn.text}
          title={t('user_api_btn_import_online')}
          wide
        >
          <View style={styles.reurlContent}>
            <UrlInput ref={urlInputRef} />
          </View>
        </ConfirmAlert>
      : null
  )
})

const styles = createStyle({
  reurlContent: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 96,
    maxHeight: 200,
    borderRadius: 8,
    textAlignVertical: 'top',
    paddingTop: 10,
    paddingBottom: 10,
    paddingLeft: 10,
    paddingRight: 10,
    fontSize: 14,
  },
})
