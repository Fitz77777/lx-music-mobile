import { memo, useRef } from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosScreenRadius } from '@/theme/ios/screenRadius'
import GlassSurface from '@/components/ios/Glass'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import ListCover from '@/components/ios/ListCover'
import ListNameEdit, { type ListNameEditType } from '@/screens/Home/Views/Mylist/MyList/ListNameEdit'
import useMyListMeta from '@/screens/Home/Views/Mylist/useMyListMeta'
import { useMyList } from '@/store/list/hook'
import { useI18n } from '@/lang'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import type { PadSidebarItem } from './Sidebar'

interface Props {
  navItems: PadSidebarItem[]
  activeId: string
  onChange: (id: string) => void
  onSearch: () => void
  /** 当前正在查看的自建歌单，用于列表行的选中态 */
  activeListId?: string | null
  bottomItems: PadSidebarItem[]
}

/**
 * 平板图标导航栏（原型 tablet.html .rail）：竖屏 iPad 与横竖屏 Android 平板使用。
 *
 * 玻璃窄条，顶部 logo，中间主导航（图标 + 小字），
 * 下面「我的」分组按同样的标签样式列出试听/收藏/自建歌单，底部是设置。
 */
export default memo(({ navItems, activeId, onChange, onSearch, activeListId, bottomItems }: Props) => {
  const { colors, accent, withAlpha } = useIOSTheme()
  const t = useI18n()
  const lists = useMyList()
  const listMeta = useMyListMeta(lists)
  const listNameEditRef = useRef<ListNameEditType>(null)

  const openList = (id: string, name: string) => {
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushListDetailScreen(componentId, id, name)
  }

  const renderItem = (item: PadSidebarItem) => {
    const active = item.id == activeId
    return (
      <Pressable
        key={item.id}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => { onChange(item.id) }}
        style={({ pressed }) => ({
          width: '100%',
          height: 60,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          backgroundColor: active
            ? withAlpha(accent, 0.12)
            : pressed ? colors.fill : 'transparent',
        })}
      >
        <IOSIcon name={item.icon} size={22} color={active ? accent : colors.secondaryLabel} />
        <IOSText
          size={10.5}
          weight={active ? '700' : '600'}
          color={active ? accent : colors.secondaryLabel}
          numberOfLines={1}
        >{item.label}</IOSText>
        {active
          ? (
              <View style={{
                position: 'absolute',
                bottom: 5,
                width: 14,
                height: 2.5,
                borderRadius: 2,
                backgroundColor: accent,
              }} />
            )
          : null}
      </Pressable>
    )
  }

  const renderList = (list: LX.List.MyListInfo) => {
    const active = list.id == activeListId
    return (
      <Pressable
        key={list.id}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => { openList(list.id, list.name) }}
        style={({ pressed }) => ({
          width: '100%',
          height: 60,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          backgroundColor: active
            ? withAlpha(accent, 0.12)
            : pressed ? colors.fill : 'transparent',
        })}
      >
        <ListCover url={listMeta[list.id]?.pic} seed={list.name} size={24} radius={7} />
        <IOSText
          size={10.5}
          weight={active ? '700' : '600'}
          color={active ? accent : colors.secondaryLabel}
          numberOfLines={1}
        >{list.name}</IOSText>
        {active
          ? (
              <View style={{
                position: 'absolute',
                bottom: 5,
                width: 14,
                height: 2.5,
                borderRadius: 2,
                backgroundColor: accent,
              }} />
            )
          : null}
      </Pressable>
    )
  }

  return (
    <>
      <GlassSurface
        glass
        androidBlur
        nativeGlass
        radius={iosScreenRadius}
        shadow="float"
        style={{ flex: 1 }}
        contentStyle={{ flex: 1 }}
      >
        <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 8, paddingTop: 16, paddingBottom: 14 }}>
          <View style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            marginBottom: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: accent,
          }}>
            <IOSIcon name="logo" size={22} color={colors.onAccent} />
          </View>

          {/* 搜索 */}
          <Pressable
            onPress={onSearch}
            accessibilityRole="button"
            accessibilityLabel={t('nav_search')}
            style={({ pressed }) => ({
              width: '100%',
              height: 60,
              borderRadius: 17,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              marginBottom: 6,
              backgroundColor: pressed ? colors.fill : 'transparent',
            })}
          >
            <IOSIcon name="search-2" size={22} color={colors.secondaryLabel} />
            <IOSText size={10.5} weight="600" color={colors.secondaryLabel} numberOfLines={1}>{t('nav_search')}</IOSText>
          </Pressable>

          {/* 主导航 */}
          <View style={{ width: '100%', gap: 5 }}>
            {navItems.map(renderItem)}
          </View>

          {/* 我的 */}
          <View style={{
            width: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 10,
            paddingTop: 14,
            paddingBottom: 6,
          }}>
            <Pressable onPress={() => { onChange('nav_love') }} hitSlop={6} accessibilityRole="button">
              <IOSText
                size={10.5}
                weight="700"
                color={activeId == 'nav_love' ? accent : colors.tertiaryLabel}
                style={{ letterSpacing: 0.8 }}
              >{t('nav_mine')}</IOSText>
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
              <IOSText size={16} weight="600" color={colors.secondaryLabel} style={{ lineHeight: 19 }}>+</IOSText>
            </Pressable>
          </View>

          {/* 歌单列表：与主导航同样的标签样式 */}
          <ScrollView
            style={{ flex: 1, width: '100%' }}
            contentContainerStyle={{ gap: 5, paddingBottom: 6 }}
            showsVerticalScrollIndicator={false}
          >
            {lists.map(renderList)}
          </ScrollView>

          {/* 底部：设置 */}
          <View style={{ width: '100%', gap: 5 }}>
            {bottomItems.map(renderItem)}
          </View>
        </View>
      </GlassSurface>
      <ListNameEdit ref={listNameEditRef} />
    </>
  )
})
