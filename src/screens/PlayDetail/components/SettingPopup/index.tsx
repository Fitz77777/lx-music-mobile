import { Children, cloneElement, forwardRef, isValidElement, useImperativeHandle, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import Popup, { type PopupType, type PopupProps } from '@/components/common/Popup'
import IOSText from '@/components/ios/Text'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

import SettingLyricProgress from './settings/SettingLyricProgress'
import SettingVolume from './settings/SettingVolume'
import SettingPlaybackRate from './settings/SettingPlaybackRate'
import SettingLrcFontSize from './settings/SettingLrcFontSize'
import SettingLrcAlign from './settings/SettingLrcAlign'

export interface SettingPopupProps extends Omit<PopupProps, 'children'> {
  direction: 'vertical' | 'horizontal'
}

export interface SettingPopupType {
  show: () => void
}

/** iOS 分组卡片：自动给最后一行去掉分隔线 */
const SettingCard = ({ children }: { children: ReactNode }) => {
  const { colors } = useIOSTheme()
  const items = Children.toArray(children).filter(Boolean)
  return (
    // 面板是玻璃，分组卡片用半透明填充，避免在玻璃里出现两块纯白
    <View style={{ borderRadius: 14, backgroundColor: colors.tertiaryFill, overflow: 'hidden' }}>
      {
        items.map((child, index) => (
          isValidElement(child)
            ? cloneElement(child as ReactElement<{ showSeparator?: boolean }>, { showSeparator: index < items.length - 1 })
            : child
        ))
      }
    </View>
  )
}

const SectionTitle = ({ children, first = false }: { children: ReactNode, first?: boolean }) => {
  const { colors, spacing } = useIOSTheme()
  return (
    <IOSText
      variant="footnote"
      color={colors.secondaryLabel}
      style={{
        marginTop: first ? 0 : spacing.xl,
        marginBottom: spacing.sm,
        marginLeft: 4,
        fontSize: 13,
        textTransform: 'uppercase',
      }}
    >{children}</IOSText>
  )
}

export default forwardRef<SettingPopupType, SettingPopupProps>(({ direction, ...props }, ref) => {
  const [visible, setVisible] = useState(false)
  const popupRef = useRef<PopupType>(null)
  const t = useI18n()

  useImperativeHandle(ref, () => ({
    show() {
      if (visible) popupRef.current?.setVisible(true)
      else {
        setVisible(true)
        requestAnimationFrame(() => {
          popupRef.current?.setVisible(true)
        })
      }
    },
  }))

  return visible
    ? (
        <Popup ref={popupRef} title={t('play_detail_setting_title')} {...props}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View onStartShouldSetResponder={() => true} style={{ paddingBottom: 4 }}>
              <SectionTitle first>{t('play_detail_setting_section_playback')}</SectionTitle>
              <SettingCard>
                <SettingVolume />
                <SettingPlaybackRate />
              </SettingCard>

              <SectionTitle>{t('play_detail_setting_section_lyric')}</SectionTitle>
              <SettingCard>
                <SettingLyricProgress />
                <SettingLrcFontSize direction={direction} />
                <SettingLrcAlign />
              </SettingCard>
            </View>
          </ScrollView>
        </Popup>
      )
    : null
})
