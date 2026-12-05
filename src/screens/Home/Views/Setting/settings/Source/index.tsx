import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'

import Input from '@/components/common/Input'
import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSButton from '@/components/ios/Button'
import IOSSwitch from '@/components/ios/Switch'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import SettingsIcon, { type SettingsIconName } from '../../components/SettingsIcon'
import { useI18n } from '@/lang'
import { toast, confirmDialog } from '@/utils/tools'
import { useSettingValue } from '@/store/setting/hook'
import { useStatus, useUserApiList } from '@/store/userApi'
import { setApiSource } from '@/core/apiSource'
import { MAX_USER_API_NUM, refreshUserApi, setUserApiUpdateUrl, setUserApiAllowShowUpdateAlert, removeUserApi } from '@/core/userApi'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { importUserApiFromUrls, parseApiUrls } from '../Basic/UserApiEditModal/action'
import ScriptImportExport, { type ScriptImportExportType } from '../Basic/UserApiEditModal/ScriptImportExport'

const formatVersion = (version: string) => /^\d/.test(version) ? `v${version}` : version

export default memo(() => {
  const t = useI18n()
  const { colors, accent, withAlpha, hairline } = useIOSTheme()
  const list = useUserApiList()
  const status = useStatus()
  const activeId = useSettingValue('common.apiSource')
  const scriptImportRef = useRef<ScriptImportExportType>(null)
  const [url, setUrl] = useState('')
  const [importing, setImporting] = useState(false)
  const [refreshing, setRefreshing] = useState<string | null>(null)
  const [editTarget, setEditTarget] = useState<LX.UserApi.UserApiInfo | null>(null)
  const [editUrl, setEditUrl] = useState('')
  const [editUpdateAlert, setEditUpdateAlert] = useState(true)

  const active = useMemo(() => list.find(item => item.id == activeId), [activeId, list])

  const handleEnable = useCallback((id: string) => {
    if (id == activeId) return
    setApiSource(id)
  }, [activeId])

  const handleRemove = useCallback(async(item: LX.UserApi.UserApiInfo) => {
    const confirm = await confirmDialog({
      message: t('user_api_remove_tip', { name: item.name }),
      cancelButtonText: t('cancel'),
      confirmButtonText: t('confirm'),
      bgClose: false,
    })
    if (!confirm) return
    const nextList = list.filter(api => api.id != item.id)
    try {
      await removeUserApi([item.id])
    } catch (err) {
      console.log(err)
      toast(t('source_manage_remove_failed'), 'long')
      return
    }
    if (item.id == activeId) {
      setApiSource(nextList[0]?.id ?? apiSourceInfo.find(api => !api.disabled)?.id ?? '')
    }
  }, [activeId, list, t])

  const handleRefresh = useCallback(async(item: LX.UserApi.UserApiInfo) => {
    if (!item.updateUrl) {
      toast(t('source_manage_no_url'))
      return
    }
    if (refreshing != null) return
    setRefreshing(item.id)
    try {
      await refreshUserApi(item.id)
      toast(t('source_manage_refresh_success'))
    } catch (err: any) {
      toast(t('source_manage_refresh_failed', { message: err?.message ?? String(err) }), 'long')
    } finally {
      setRefreshing(null)
    }
  }, [refreshing, t])

  const handleEdit = useCallback((item: LX.UserApi.UserApiInfo) => {
    setEditTarget(item)
    setEditUrl(item.updateUrl ?? '')
    setEditUpdateAlert(item.allowShowUpdateAlert)
  }, [])

  const handleSaveUrl = useCallback(async() => {
    if (!editTarget) return
    try {
      if (!await setUserApiUpdateUrl(editTarget.id, editUrl)) {
        toast(t('source_manage_url_update_failed'), 'long')
        return
      }
      await setUserApiAllowShowUpdateAlert(editTarget.id, editUpdateAlert)
    } catch (err) {
      console.log(err)
      toast(t('source_manage_url_update_failed'), 'long')
      return
    }
    setEditTarget(null)
    toast(t('source_manage_url_updated'))
  }, [editTarget, editUpdateAlert, editUrl, t])

  const handleImportUrl = useCallback(async() => {
    const urls = parseApiUrls(url)
    if (!urls.length) {
      toast(t('user_api_btn_import_online_empty_tip'))
      return
    }
    if (urls.length + list.length > MAX_USER_API_NUM) {
      toast(t('user_api_max_tip'), 'long')
      return
    }
    setImporting(true)
    try {
      const result = await importUserApiFromUrls(urls)
      if (result.failed.length) {
        setUrl(result.failed.map(item => item.url).join('\n'))
        toast(t('user_api_btn_import_online_summary', { n: result.successCount, m: result.failed.length }), 'long')
      } else {
        setUrl('')
        toast(t('user_api_import_success_tip'))
      }
    } finally {
      setImporting(false)
    }
  }, [list.length, t, url])

  const cardStyle = {
    marginHorizontal: 14,
    marginBottom: 12,
    borderRadius: 18,
    borderWidth: hairline,
    borderColor: colors.rowSeparator,
    backgroundColor: colors.solidCard,
    padding: 16,
  } as const

  const actionButton = (name: SettingsIconName, color: string, onPress: () => void, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.secondaryFill : 'transparent',
      })}
    >
      <SettingsIcon name={name} size={18} color={color} />
    </Pressable>
  )

  return (
    <>
      {
        active
          ? (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginHorizontal: 14,
                marginBottom: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 14,
                backgroundColor: withAlpha(accent, 0.12),
              }}>
                <IOSIcon name="play" size={13} color={accent} />
                <IOSText variant="footnote" color={accent} numberOfLines={1}>
                  {t('source_manage_current_playing')}：{active.name}
                </IOSText>
              </View>
            )
          : null
      }

      <IOSText
        variant="caption1"
        color={colors.secondaryLabel}
        style={{ paddingHorizontal: 26, paddingBottom: 8, paddingTop: 2 }}
      >{t('source_manage_imported')}</IOSText>

      {
        list.length
          ? list.map(item => {
            const isActive = item.id == activeId
            const sourceCount = Object.keys(item.sources ?? {}).length
            return (
              <Pressable
                key={item.id}
                onPress={() => { handleEnable(item.id) }}
                accessibilityRole="button"
                accessibilityLabel={item.name}
                style={({ pressed }) => [cardStyle, pressed ? { opacity: 0.9 } : null]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    marginRight: 10,
                    backgroundColor: isActive ? (status.status ? '#34C759' : accent) : colors.tertiaryLabel,
                  }} />
                  <IOSText size={17} weight="600" numberOfLines={1} style={{ flex: 1 }}>{item.name}</IOSText>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    {actionButton('refresh', item.updateUrl ? (refreshing == item.id ? colors.tertiaryLabel : accent) : colors.tertiaryLabel, () => { void handleRefresh(item) }, t('source_manage_refresh'))}
                    {actionButton('pencil', accent, () => { handleEdit(item) }, t('source_manage_edit_url'))}
                    {actionButton('trash', colors.systemRed, () => { void handleRemove(item) }, t('source_manage_delete'))}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7, marginTop: 7 }}>
                  {item.version
                    ? <IOSText variant="footnote" color={colors.secondaryLabel}>{formatVersion(item.version)}</IOSText>
                    : null}
                  {
                    item.updateUrl
                      ? (
                          <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: withAlpha('#0A84FF', 0.14) }}>
                            <IOSText variant="caption2" color="#0A84FF">URL</IOSText>
                          </View>
                        )
                      : null
                  }
                  {sourceCount > 0
                    ? <IOSText variant="footnote" color={colors.secondaryLabel}>{t('source_manage_source_count', { count: sourceCount })}</IOSText>
                    : null}
                  {
                    isActive
                      ? (
                          <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: withAlpha(accent, 0.14) }}>
                            <IOSText variant="caption2" color={accent} weight="600">{t('source_manage_current')}</IOSText>
                          </View>
                        )
                      : null
                  }
                  <View
                    accessible
                    accessibilityLabel={t('user_api_allow_show_update_alert')}
                    style={{ marginLeft: 'auto', paddingLeft: 8 }}
                  >
                    <SettingsIcon
                      name={item.allowShowUpdateAlert ? 'bell' : 'bell-off'}
                      size={14}
                      color={item.allowShowUpdateAlert ? accent : colors.tertiaryLabel}
                    />
                  </View>
                </View>
                {
                  item.description
                    ? <IOSText variant="footnote" color={colors.secondaryLabel} numberOfLines={2} style={{ marginTop: 7 }}>{item.description}</IOSText>
                    : null
                }
              </Pressable>
            )
          })
          : (
              <View style={[cardStyle, { alignItems: 'center', paddingVertical: 36 }]}>
                <Svg width={54} height={54} viewBox="0 0 54 54" fill="none">
                  <Rect x="4" y="4" width="46" height="46" rx="12" stroke={colors.tertiaryLabel} strokeWidth={2} strokeDasharray="7 6" />
                </Svg>
                <IOSText variant="footnote" color={colors.secondaryLabel} style={{ marginTop: 10 }}>{t('source_manage_empty')}</IOSText>
              </View>
            )
      }

      <IOSText
        variant="caption1"
        color={colors.secondaryLabel}
        style={{ paddingHorizontal: 26, paddingBottom: 8, paddingTop: 12 }}
      >{t('source_manage_add')}</IOSText>

      <View style={[cardStyle, { padding: 12 }]}>
        <View style={{
          height: 48,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 12,
          paddingHorizontal: 12,
          backgroundColor: colors.fill,
        }}>
          <SettingsIcon name="link" size={18} color={colors.secondaryLabel} />
          <Input
            value={url}
            onChangeText={setUrl}
            placeholder={t('source_manage_url_placeholder')}
            placeholderTextColor={colors.placeholderText}
            selectionColor={accent}
            style={{ flex: 1, height: 44, paddingHorizontal: 0, marginLeft: 8, color: colors.label, fontSize: 15 }}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Pressable
            onPress={() => { void handleImportUrl() }}
            disabled={importing}
            style={({ pressed }) => ({
              flex: 1,
              height: 44,
              borderRadius: 12,
              borderWidth: hairline,
              borderColor: colors.rowSeparator,
              backgroundColor: colors.fill,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              opacity: importing ? 0.45 : pressed ? 0.65 : 1,
            })}
          >
            <SettingsIcon name="download" size={17} color={colors.label} />
            <IOSText variant="subheadline" weight="500">{t('source_manage_import_url')}</IOSText>
          </Pressable>
          <Pressable
            onPress={() => { scriptImportRef.current?.import() }}
            style={({ pressed }) => ({
              flex: 1,
              height: 44,
              borderRadius: 12,
              borderWidth: hairline,
              borderColor: colors.rowSeparator,
              backgroundColor: colors.fill,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <SettingsIcon name="file" size={17} color={colors.label} />
            <IOSText variant="subheadline" weight="500">{t('source_manage_import_file')}</IOSText>
          </Pressable>
        </View>
      </View>

      <IOSText
        variant="caption1"
        color={colors.secondaryLabel}
        style={{ paddingHorizontal: 26, paddingTop: 4, lineHeight: 18 }}
      >{t('user_api_note')}</IOSText>

      <ScriptImportExport ref={scriptImportRef} />

      <IOSBottomSheet
        visible={editTarget != null}
        onClose={() => { setEditTarget(null) }}
        title={t('source_manage_edit_url_title')}
      >
        <View style={{
          height: 46,
          borderRadius: 12,
          paddingHorizontal: 12,
          backgroundColor: colors.fill,
          justifyContent: 'center',
        }}>
          <Input
            value={editUrl}
            onChangeText={setEditUrl}
            placeholder={t('source_manage_url_placeholder')}
            placeholderTextColor={colors.placeholderText}
            selectionColor={accent}
            autoCapitalize="none"
            style={{ height: 44, paddingHorizontal: 0, color: colors.label, fontSize: 15 }}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
          <IOSText variant="body" style={{ flex: 1 }}>{t('user_api_allow_show_update_alert')}</IOSText>
          <IOSSwitch value={editUpdateAlert} onValueChange={setEditUpdateAlert} />
        </View>
        <IOSButton
          variant="filled"
          title={t('done')}
          onPress={() => { void handleSaveUrl() }}
          style={{ alignSelf: 'stretch', marginTop: 16 }}
        />
      </IOSBottomSheet>
    </>
  )
})
