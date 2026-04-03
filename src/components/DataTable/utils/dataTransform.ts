/**
 * enumMap を使用して値を表示テキストに変換する
 */
export function applyEnumMap(
  value: unknown,
  enumMap: Record<string, string | number>,
): string {
  const stringValue = String(value)
  return String(enumMap[stringValue] ?? value)
}

/**
 * format タイプに基づいて値をフォーマットする
 */
export function applyFormat(
  value: unknown,
  format: 'date' | 'datetime' | 'currency' | 'number',
): string {
  if (value === null || value === undefined) return ''

  switch (format) {
    case 'date': {
      const date = new Date(value as string | number)
      return date.toLocaleDateString('ja-JP')
    }
    case 'datetime': {
      const date = new Date(value as string | number)
      return date.toLocaleString('ja-JP')
    }
    case 'currency': {
      const num = Number(value)
      return num.toLocaleString('ja-JP', {
        style: 'currency',
        currency: 'JPY',
      })
    }
    case 'number': {
      const num = Number(value)
      return num.toLocaleString('ja-JP')
    }
    default:
      return String(value)
  }
}

/**
 * ネストフィールド（"user.name"）の値を取得する
 */
export function getNestedValue(
  obj: Record<string, unknown>,
  path: string,
): unknown {
  return path.split('.').reduce((current, key) => {
    if (current && typeof current === 'object' && key in current) {
      return (current as Record<string, unknown>)[key]
    }
    return undefined
  }, obj as unknown)
}
