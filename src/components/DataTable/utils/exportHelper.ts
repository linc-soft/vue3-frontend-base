import type { ExportOptions } from '../types'
import { applyEnumMap, applyFormat, getNestedValue } from './dataTransform'

/**
 * テーブルデータを CSV 形式でエクスポートする
 */
export function exportToCsv(options: ExportOptions): void {
  const { filename, columns, data } = options

  // ヘッダー行を作成
  const headers = columns
    .filter((col) => col.visible !== false)
    .map((col) => col.label || col.prop || col.key || '')

  // データ行を作成
  const rows = data.map((row) =>
    columns
      .filter((col) => col.visible !== false)
      .map((col) => {
        let value = ''
        if (col.prop) {
          value = String(getNestedValue(row, col.prop) ?? '')
          // enumMap を適用
          if (col.enumMap && value) {
            value = applyEnumMap(value, col.enumMap)
          }
          // フォーマットを適用
          if (col.format && value) {
            value = applyFormat(value, col.format)
          }
        }
        // CSV のエスケープ
        if (value.includes(',') || value.includes('"') || value.includes('\n')) {
          value = `"${value.replace(/"/g, '""')}"` // ダブルクォートをエスケープ
        }
        return value
      }),
  )

  // CSV 文字列を組立
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\n')

  // Blob を作成し、ダウンロード実行
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * テーブルデータを Excel 形式でエクスポートする
 * （簡易実装：実際には xlsx ライブラリが必要）
 */
export function exportToExcel(options: ExportOptions): void {
  // 簡易実装：CSV と同じ形式でエクスポート
  // 本来は xlsx ライブラリを使用して実装する
  console.warn(
    'Excel エクスポートは実装予定です。現在は CSV 形式でエクスポートします。',
  )
  exportToCsv(options)
}
