import { createContext, useContext } from 'react'

/**
 * 平板设置：右侧二级菜单不铺白色分组卡片，直接落在页面背景上。
 * 手机设置仍使用默认的实底分组卡片。
 */
export const SettingFlatContext = createContext(false)

export const useSettingFlat = () => useContext(SettingFlatContext)
