import type { TableColumnConfig } from '@/schemas/table'

/**
 * 列の一意識別子を解決する（フォールバックロジック: key → prop → slot）
 * @returns 列の一意識別子文字列
 */
export function resolveColumnKey(column: TableColumnConfig): string {
  if (column.key) return column.key
  if (column.prop) return column.prop
  if (column.slot) return column.slot
  throw new Error('列に key、prop、または slot のいずれかが必要です')
}
