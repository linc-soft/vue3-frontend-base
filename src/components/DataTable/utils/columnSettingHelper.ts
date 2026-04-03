import type { ColumnVisibility } from '../types'

/**
 * 列設定の永続化キー生成
 */
export function getColumnSettingKey(tableId: string): string {
  return `datatable_column_settings_${tableId}`
}

/**
 * 列設定を localStorage に保存する
 */
export function saveColumnSettings(
  tableId: string,
  settings: ColumnVisibility[],
): void {
  const key = getColumnSettingKey(tableId)
  localStorage.setItem(key, JSON.stringify(settings))
}

/**
 * localStorage から列設定を復元する
 */
export function loadColumnSettings(
  tableId: string,
): ColumnVisibility[] | null {
  try {
    const key = getColumnSettingKey(tableId)
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : null
  } catch {
    console.error('列設定の復元に失敗しました')
    return null
  }
}
