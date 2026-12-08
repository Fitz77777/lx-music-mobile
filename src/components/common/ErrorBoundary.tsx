import { Component, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * 调试用错误边界：渲染期抛错时把信息直接画在屏幕上。
 * Release 包里 React 渲染错误通常只表现为白屏，看不到任何原因。
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.log('[ErrorBoundary]', error?.message, error?.stack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const detail = String(error.stack ?? error.message ?? error)
    return (
      <View style={{ flex: 1, backgroundColor: '#B00020', paddingHorizontal: 12, paddingTop: 64, paddingBottom: 24 }}>
        <ScrollView>
          <Text selectable style={{ color: '#FFFFFF', fontSize: 12, lineHeight: 16 }}>
            {`RENDER ERROR\n\n${detail}`}
          </Text>
        </ScrollView>
      </View>
    )
  }
}
