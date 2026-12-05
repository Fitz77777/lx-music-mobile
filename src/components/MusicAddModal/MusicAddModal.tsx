import { forwardRef, useImperativeHandle, useState } from 'react'
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { toast, confirmDialog } from '@/utils/tools'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useMusicExistsList, useMyList } from '@/store/list/hook'
import listState from '@/store/list/state'
import { addListMusics, createUserList, moveListMusics } from '@/core/list'
import settingState from '@/store/setting/state'

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo | null
  listId: string
  isMove: boolean
}

const initSelectInfo = {}

export interface MusicAddModalProps {
  onAdded?: () => void
}

export interface MusicAddModalType {
  show: (info: SelectInfo) => void
}

const PlaylistRow = ({ info, musicInfo, isLast, onPress }: {
  info: LX.List.MyListInfo
  musicInfo: LX.Music.MusicInfo
  isLast: boolean
  onPress: (info: LX.List.MyListInfo) => void
}) => {
  const { colors, accent, hairline, withAlpha } = useIOSTheme()
  const exists = useMusicExistsList(info, musicInfo)

  return (
    <Pressable
      onPress={() => {
        if (exists) {
          toast(global.i18n.t('list_add_tip_exists'))
          return
        }
        onPress(info)
      }}
      accessibilityRole="button"
      style={({ pressed }) => ({
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: pressed ? colors.secondaryFill : 'transparent',
      })}
    >
      <View style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        marginRight: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: withAlpha(accent, 0.12),
      }}>
        <IOSText size={16} weight="600" color={accent}>{info.name.slice(0, 1) || '#'}</IOSText>
      </View>
      <IOSText variant="body" numberOfLines={1} style={{ flex: 1, opacity: exists ? 0.45 : 1 }}>{info.name}</IOSText>
      <IOSIcon
        name={exists ? 'checkbox-marked' : 'checkbox-blank-outline'}
        size={18}
        color={exists ? accent : colors.quaternaryLabel}
      />
      {!isLast
        ? (
            <View style={{
              position: 'absolute',
              left: 62,
              right: 0,
              bottom: 0,
              height: hairline,
              backgroundColor: colors.rowSeparator,
            }} />
          )
        : null}
    </Pressable>
  )
}

/**
 * iOS 26「添加到歌单 / 移动到歌单」浮层：
 * 底部面板 + 歌单列表（已存在打勾）+ 内联新建列表，替代原来的居中对话框。
 */
export default forwardRef<MusicAddModalType, MusicAddModalProps>(({ onAdded }, ref) => {
  const t = useI18n()
  const { colors, accent, hairline } = useIOSTheme()
  const { height: windowHeight } = useWindowDimensions()
  const allList = useMyList()
  const [visible, setVisible] = useState(false)
  const [selectInfo, setSelectInfo] = useState<SelectInfo>(initSelectInfo as SelectInfo)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')

  useImperativeHandle(ref, () => ({
    show(selectInfo) {
      setSelectInfo(selectInfo)
      setCreating(false)
      setNewName('')
      setVisible(true)
    },
  }))

  const handleHide = () => {
    setVisible(false)
    setCreating(false)
    setNewName('')
  }

  const handleSelect = (listInfo: LX.List.MyListInfo) => {
    const musicInfo = selectInfo.musicInfo
    if (!musicInfo) return
    const location = settingState.setting['list.addMusicLocationType']
    const request = selectInfo.isMove
      ? moveListMusics(selectInfo.listId, listInfo.id, [musicInfo], location)
      : addListMusics(listInfo.id, [musicInfo], location)
    void request.then(() => {
      onAdded?.()
      toast(t(selectInfo.isMove ? 'list_edit_action_tip_move_success' : 'list_edit_action_tip_add_success'))
      handleHide()
    }).catch(() => {
      toast(t(selectInfo.isMove ? 'list_edit_action_tip_move_failed' : 'list_edit_action_tip_add_failed'))
    })
  }

  const handleCreate = () => {
    const name = newName.trim()
    const musicInfo = selectInfo.musicInfo
    if (!name || !musicInfo) return
    void (listState.userList.some(l => l.name == name) ? confirmDialog({
      message: t('list_duplicate_tip'),
    }) : Promise.resolve(true)).then(async confirmed => {
      if (!confirmed) return
      const id = `userlist_${Date.now()}`
      const location = settingState.setting['list.addMusicLocationType']
      try {
        // 先把歌曲写入新列表的存储，再创建歌单：
        // 创建歌单会触发「我的」页重载，若先创建再添加，重载可能把刚加的歌曲缓存覆盖成空
        await (selectInfo.isMove
          ? moveListMusics(selectInfo.listId, id, [musicInfo], location)
          : addListMusics(id, [musicInfo], location))
        await createUserList(listState.userList.length, [{ id, name, locationUpdateTime: Date.now() }])
        onAdded?.()
        toast(t(selectInfo.isMove ? 'list_edit_action_tip_move_success' : 'list_edit_action_tip_add_success'))
        handleHide()
      } catch (err) {
        console.log(err)
        toast(t(selectInfo.isMove ? 'list_edit_action_tip_move_failed' : 'list_edit_action_tip_add_failed'))
      }
    })
  }

  const musicInfo = selectInfo.musicInfo
  const description = musicInfo
    ? `${musicInfo.name}${musicInfo.singer ? ` · ${musicInfo.singer}` : ''}`
    : undefined

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={handleHide}
      title={t(selectInfo.isMove ? 'list_move_sheet_title' : 'list_add_sheet_title')}
      description={description}
    >
      {
        musicInfo
          ? (
              <>
                <ScrollView
                  style={{ maxHeight: Math.min(420, windowHeight * 0.45) }}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    backgroundColor: colors.secondaryBackground,
                  }}>
                    {
                      allList.map((info, index) => (
                        <PlaylistRow
                          key={info.id}
                          info={info}
                          musicInfo={musicInfo}
                          isLast={index == allList.length - 1 && !creating}
                          onPress={handleSelect}
                        />
                      ))
                    }
                    {
                      creating
                        ? (
                            <View style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 10,
                              paddingHorizontal: 14,
                              paddingVertical: 10,
                              borderTopWidth: allList.length ? hairline : 0,
                              borderTopColor: colors.rowSeparator,
                            }}>
                              <TextInput
                                value={newName}
                                onChangeText={setNewName}
                                placeholder={t('list_create_input_placeholder')}
                                placeholderTextColor={colors.placeholderText}
                                returnKeyType="done"
                                onSubmitEditing={handleCreate}
                                maxLength={100}
                                autoFocus
                                style={{
                                  flex: 1,
                                  height: 40,
                                  borderRadius: 10,
                                  paddingHorizontal: 12,
                                  fontSize: 15,
                                  color: colors.label,
                                  backgroundColor: colors.fill,
                                }}
                              />
                              <Pressable
                                onPress={handleCreate}
                                disabled={!newName.trim()}
                                hitSlop={6}
                                accessibilityRole="button"
                                style={({ pressed }) => ({ opacity: !newName.trim() ? 0.4 : pressed ? 0.5 : 1 })}
                              >
                                <IOSText variant="body" weight="600" color={accent}>{t('done')}</IOSText>
                              </Pressable>
                              <Pressable
                                onPress={() => { setCreating(false); setNewName('') }}
                                hitSlop={6}
                                accessibilityRole="button"
                                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
                              >
                                <IOSText variant="body" color={colors.secondaryLabel}>{t('cancel')}</IOSText>
                              </Pressable>
                            </View>
                          )
                        : (
                            <Pressable
                              onPress={() => { setCreating(true) }}
                              accessibilityRole="button"
                              style={({ pressed }) => ({
                                minHeight: 54,
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingHorizontal: 14,
                                paddingVertical: 8,
                                borderTopWidth: allList.length ? hairline : 0,
                                borderTopColor: colors.rowSeparator,
                                backgroundColor: pressed ? colors.secondaryFill : 'transparent',
                              })}
                            >
                              <View style={{
                                width: 36,
                                height: 36,
                                borderRadius: 10,
                                marginRight: 12,
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderWidth: hairline,
                                borderColor: colors.rowSeparator,
                                borderStyle: 'dashed',
                              }}>
                                <IOSText size={20} color={accent} style={{ marginTop: -1 }}>+</IOSText>
                              </View>
                              <IOSText variant="body" weight="500" color={accent}>{t('list_create')}</IOSText>
                            </Pressable>
                          )
                    }
                  </View>
                </ScrollView>
                <Pressable
                  onPress={handleHide}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    height: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 8,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <IOSText color={accent}>{t('cancel')}</IOSText>
                </Pressable>
              </>
            )
          : null
      }
    </IOSBottomSheet>
  )
})
