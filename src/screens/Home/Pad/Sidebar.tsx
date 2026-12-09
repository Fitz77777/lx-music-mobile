import { memo, useRef } from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosScreenRadius } from '@/theme/ios/screenRadius'
import GlassSurface from '@/components/ios/Glass'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { useI18n } from '@/lang'
import ListNameEdit, { type ListNameEditType } from '@/screens/Home/Views/Mylist/MyList/ListNameEdit'
import { useMyList } from '@/store/list/hook'
import useMyListMeta from '@/screens/Home/Views/Mylist/useMyListMeta'
import ListCover from '@/components/ios/ListCover'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'

export interface PadSidebarItem {
  id: string
  label: string
  icon: string
}

interface Props {
  /** 主导航（推荐 / 歌单 / 排行榜） */
  navItems: PadSidebarItem[]
  activeId: string
  onChange: (id: string) => void
  /** 点搜索按钮打开搜索浮层 */
  onSearch: () => void
  /** 底部固定入口（设置） */
  bottomItems: PadSidebarItem[]
  /** 当前正在查看的自建歌单（页面栈里打开的详情页），用于选中高亮 */
  activeListId?: string | null
}

/**
 * 平板侧边栏（原型 tablet.html .sidebar）：玻璃卡片，258pt。
 *
 * 结构：品牌 → 搜索 → 主导航 → 「我的」歌单列表 → 底部设置。
 * 竖屏与 Android 平板改用 Rail 图标栏。
 */
export default memo(({ navItems, activeId, onChange, onSearch, bottomItems, activeListId }: Props) => {
  const { colors, accent, withAlpha } = useIOSTheme()
  const t = useI18n()
  const lists = useMyList()
  // 前两个是内置的「试听列表」「我的收藏」，其余是自建歌单（原型只放前几个）
  const libraryLists = lists.slice(0, 2 + 3)
  const listMeta = useMyListMeta(libraryLists)
  const listNameEditRef = useRef<ListNameEditType>(null)

  const openList = (id: string, name: string) => {
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushListDetailScreen(componentId, id, name)
  }

  const renderNavItem = (item: PadSidebarItem) => {
    const active = item.id == activeId
    return (
      <Pressable
        key={item.id}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => { onChange(item.id) }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          height: 44,
          paddingHorizontal: 12,
          borderRadius: 13,
          backgroundColor: active
            ? withAlpha(accent, 0.12)
            : pressed ? colors.fill : 'transparent',
        })}
      >
        <IOSIcon name={item.icon} size={20} color={active ? accent : colors.secondaryLabel} />
        <IOSText
          size={14.5}
          weight={active ? '700' : '600'}
          color={active ? accent : colors.label}
          numberOfLines={1}
        >{item.label}</IOSText>
      </Pressable>
    )
  }

  return (
    <GlassSurface
      glass
      androidBlur
      nativeGlass
      radius={iosScreenRadius}
      shadow="float"
      style={{ flex: 1 }}
      contentStyle={{ flex: 1 }}
    >
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 18, paddingBottom: 14 }}>
        {/* 品牌 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 4, paddingBottom: 16 }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: accent,
          }}>
            <IOSIcon name="logo" size={21} color={colors.onAccent} />
          </View>
          <View style={{ minWidth: 0 }}>
            <IOSText size={16.5} weight="700" numberOfLines={1} style={{ letterSpacing: -0.3 }}>LX Music</IOSText>
          </View>
        </View>

        {/* 搜索 */}
        <Pressable
          onPress={onSearch}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            height: 40,
            paddingHorizontal: 11,
            borderRadius: 13,
            marginBottom: 14,
            backgroundColor: pressed ? colors.secondaryFill : colors.fill,
          })}
        >
          <IOSIcon name="search-2" size={16} color={colors.tertiaryLabel} />
          <IOSText size={13.5} color={colors.secondaryLabel} numberOfLines={1}>{t('search_input_placeholder')}</IOSText>
        </Pressable>

        {/* 主导航 */}
        <View style={{ gap: 3 }}>
          {navItems.map(renderNavItem)}
        </View>

        {/* 我的 */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 10,
          paddingTop: 20,
          paddingBottom: 8,
        }}>
          <Pressable onPress={() => { onChange('nav_love') }} hitSlop={6} accessibilityRole="button">
            <IOSText size={10.5} weight="700" color={colors.tertiaryLabel} style={{ letterSpacing: 0.8 }}>
              {t('nav_love')}
            </IOSText>
          </Pressable>
          <Pressable
            onPress={() => { listNameEditRef.current?.showCreate(lists.length) }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={t('list_create')}
            style={({ pressed }) => ({
              width: 24,
              height: 24,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.secondaryFill : 'transparent',
            })}
          >
            <IOSText size={17} weight="600" color={colors.secondaryLabel} style={{ lineHeight: 20 }}>+</IOSText>
          </Pressable>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 6 }} showsVerticalScrollIndicator={false}>
          {
            libraryLists.map(list => (
              <Pressable
                key={list.id}
                onPress={() => { openList(list.id, list.name) }}
                accessibilityRole="button"
                style={({ pressed }) => {
                  const active = list.id == activeListId
                  return {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 6,
                    borderRadius: 12,
                    backgroundColor: active
                      ? withAlpha(accent, 0.12)
                      : pressed ? colors.secondaryFill : 'transparent',
                  }
                }}
              >
                <ListCover
                  url={listMeta[list.id]?.pic}
                  seed={list.name}
                  size={32}
                  radius={9}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <IOSText
                    size={12.8}
                    weight={list.id == activeListId ? '700' : '600'}
                    color={list.id == activeListId ? accent : colors.label}
                    numberOfLines={1}
                  >{list.name}</IOSText>
                  <IOSText size={10.5} color={colors.tertiaryLabel} numberOfLines={1} style={{ marginTop: 2 }}>
                    {t('list_song_count', { count: listMeta[list.id]?.count ?? 0 })}
                  </IOSText>
                </View>
              </Pressable>
            ))
          }
        </ScrollView>

        {/* 底部：设置 */}
        <View style={{ paddingTop: 12, borderTopWidth: 0.5, borderTopColor: colors.rowSeparator }}>
          {bottomItems.map(item => (
            <Pressable
              key={item.id}
              onPress={() => { onChange(item.id) }}
              accessibilityRole="button"
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                height: 40,
                paddingHorizontal: 12,
                borderRadius: 11,
                backgroundColor: item.id == activeId
                  ? withAlpha(accent, 0.12)
                  : pressed ? colors.secondaryFill : 'transparent',
              })}
            >
              <IOSIcon name={item.icon} size={17} color={item.id == activeId ? accent : colors.secondaryLabel} />
              <IOSText
                size={12.5}
                weight={item.id == activeId ? '700' : '600'}
                color={item.id == activeId ? accent : colors.secondaryLabel}
                numberOfLines={1}
              >{item.label}</IOSText>
            </Pressable>
          ))}
        </View>
      </View>
      <ListNameEdit ref={listNameEditRef} />
    </GlassSurface>
  )
})
