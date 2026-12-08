import { useEffect, useState } from 'react'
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

const ROW_HEIGHT = 54

/** 歌单行：左侧首字图标 + 歌单名（单曲添加时右侧显示是否已在该歌单） */
const PlaylistRow = ({ info, exists, isLast, onPress }: {
  info: LX.List.MyListInfo
  exists: boolean
  isLast: boolean
  onPress: (info: LX.List.MyListInfo) => void
}) => {
  const { colors, accent, hairline, withAlpha } = useIOSTheme()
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
        minHeight: ROW_HEIGHT,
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
      {exists
        ? <IOSIcon name="checkbox-marked" size={18} color={accent} />
        : null}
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

/** 单曲添加时逐行查询「是否已在该歌单」 */
const CheckedPlaylistRow = ({ info, musicInfo, isLast, onPress }: {
  info: LX.List.MyListInfo
  musicInfo: LX.Music.MusicInfo
  isLast: boolean
  onPress: (info: LX.List.MyListInfo) => void
}) => {
  const exists = useMusicExistsList(info, musicInfo)
  return <PlaylistRow info={info} exists={exists} isLast={isLast} onPress={onPress} />
}

export interface PickerSheetProps {
  visible: boolean
  title: string
  description?: string
  /** 移动（true）会把歌曲从来源歌单移除，否则只添加 */
  isMove: boolean
  /** 要添加/移动的歌曲，单曲添加时长度为 1 */
  musicList: LX.Music.MusicInfo[]
  /** 移动时的来源歌单，会从候选里排除 */
  sourceListId?: string
  /** 传入后行尾显示「已在该歌单」勾选（仅单曲添加） */
  checkMusic?: LX.Music.MusicInfo | null
  onClose: () => void
  onDone?: () => void
}

/**
 * 「添加到歌单 / 移动到歌单」面板（原型 .sheet）。
 * 单曲与多选共用同一套版式：玻璃底部面板 + 歌单行 + 内联新建。
 */
export default ({
  visible,
  title,
  description,
  isMove,
  musicList,
  sourceListId,
  checkMusic,
  onClose,
  onDone,
}: PickerSheetProps) => {
  const t = useI18n()
  const { colors, accent, hairline } = useIOSTheme()
  const { height: windowHeight } = useWindowDimensions()
  const allList = useMyList()
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')

  useEffect(() => {
    if (visible) return
    setCreating(false)
    setNewName('')
  }, [visible])

  // 移动时不能选来源歌单；单纯的「添加」保留全部歌单
  const selectableList = isMove && sourceListId
    ? allList.filter(item => item.id != sourceListId)
    : allList

  const handleSelect = (listInfo: LX.List.MyListInfo) => {
    if (!musicList.length) return
    const location = settingState.setting['list.addMusicLocationType']
    const request = isMove
      ? moveListMusics(sourceListId ?? '', listInfo.id, [...musicList], location)
      : addListMusics(listInfo.id, [...musicList], location)
    void request.then(() => {
      onDone?.()
      toast(t(isMove ? 'list_edit_action_tip_move_success' : 'list_edit_action_tip_add_success'))
      onClose()
    }).catch(() => {
      toast(t(isMove ? 'list_edit_action_tip_move_failed' : 'list_edit_action_tip_add_failed'))
    })
  }

  const handleCreate = () => {
    const name = newName.trim()
    if (!name || !musicList.length) return
    void (listState.userList.some(l => l.name == name) ? confirmDialog({
      message: t('list_duplicate_tip'),
    }) : Promise.resolve(true)).then(async confirmed => {
      if (!confirmed) return
      const id = `userlist_${Date.now()}`
      const location = settingState.setting['list.addMusicLocationType']
      try {
        // 先把歌曲写入新列表的存储，再创建歌单：
        // 创建歌单会触发「我的」页重载，若先创建再添加，重载可能把刚加的歌曲缓存覆盖成空
        await (isMove
          ? moveListMusics(sourceListId ?? '', id, [...musicList], location)
          : addListMusics(id, [...musicList], location))
        await createUserList(listState.userList.length, [{ id, name, locationUpdateTime: Date.now() }])
        onDone?.()
        toast(t(isMove ? 'list_edit_action_tip_move_success' : 'list_edit_action_tip_add_success'))
        onClose()
      } catch (err) {
        console.log(err)
        toast(t(isMove ? 'list_edit_action_tip_move_failed' : 'list_edit_action_tip_add_failed'))
      }
    })
  }

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      description={description}
    >
      <ScrollView
        style={{ maxHeight: Math.min(420, windowHeight * 0.45), flexGrow: 0 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: colors.tertiaryFill,
        }}>
          {
            selectableList.map((info, index) => (
              checkMusic
                ? (
                    <CheckedPlaylistRow
                      key={info.id}
                      info={info}
                      musicInfo={checkMusic}
                      isLast={index == selectableList.length - 1 && !creating}
                      onPress={handleSelect}
                    />
                  )
                : (
                    <PlaylistRow
                      key={info.id}
                      info={info}
                      exists={false}
                      isLast={index == selectableList.length - 1 && !creating}
                      onPress={handleSelect}
                    />
                  )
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
                    borderTopWidth: selectableList.length ? hairline : 0,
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
                      minHeight: ROW_HEIGHT,
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderTopWidth: selectableList.length ? hairline : 0,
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
    </IOSBottomSheet>
  )
}
