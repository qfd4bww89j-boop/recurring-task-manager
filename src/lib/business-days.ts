/**
 * 営業日計算ユーティリティ
 * 営業日判定：土日のみ除外（祝日は考慮しない）
 */

/**
 * 指定日が営業日（平日）かどうかを判定
 */
export function isBusinessDay(date: Date): boolean {
  const dayOfWeek = date.getDay()
  // 0: 日曜, 6: 土曜
  return dayOfWeek !== 0 && dayOfWeek !== 6
}

/**
 * 指定した年月の第N営業日を取得
 * N が月内営業日数を超えた場合は最終営業日を返す
 * @param year 年
 * @param month 月（1-12）
 * @param nth 第N営業日（1から開始）
 * @returns Date
 */
export function getNthBusinessDay(year: number, month: number, nth: number): Date {
  if (nth < 1) {
    throw new Error('nth must be at least 1')
  }
  
  // 月初を取得
  const firstDay = new Date(year, month - 1, 1)
  // 次の月初（月末日を計算するため）
  const nextMonth = new Date(year, month, 1)
  const lastDayOfMonth = new Date(nextMonth.getTime() - 24 * 60 * 60 * 1000)
  
  let businessDayCount = 0
  let lastBusinessDay: Date | null = null
  let result: Date | null = null
  
  for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
    const current = new Date(year, month - 1, day)
    if (isBusinessDay(current)) {
      businessDayCount++
      lastBusinessDay = current
      if (businessDayCount === nth) {
        result = current
        break
      }
    }
  }
  
  // N が月内営業日数を超えた場合は最終営業日を返す
  if (!result && lastBusinessDay) {
    return lastBusinessDay
  }
  
  if (!result) {
    throw new Error(`No business days found in ${year}-${month}`)
  }
  
  return result
}

/**
 * 指定した年月の特定日付を取得
 * 日付が月の日数を超える場合は月末日を返す
 * @param year 年
 * @param month 月（1-12）
 * @param day 日
 * @returns Date
 */
export function getMonthlyDate(year: number, month: number, day: number): Date {
  // 月末日を取得
  const lastDayOfMonth = new Date(year, month, 0).getDate()
  const actualDay = Math.min(day, lastDayOfMonth)
  return new Date(year, month - 1, actualDay)
}

/**
 * 2つのYYYY-MM間の月数差を計算
 * @param startYearMonth 起点（YYYY-MM）
 * @param targetYearMonth 対象（YYYY-MM）
 * @returns 月数差（targetが過去の場合は負の値）
 */
export function monthsBetween(startYearMonth: string, targetYearMonth: string): number {
  const [startYear, startMonth] = startYearMonth.split('-').map(Number)
  const [targetYear, targetMonth] = targetYearMonth.split('-').map(Number)
  
  return (targetYear - startYear) * 12 + (targetMonth - startMonth)
}

/**
 * テンプレートが指定月に該当するかを判定
 * @param startYearMonth テンプレートの起点月（YYYY-MM）
 * @param intervalMonths 繰り返し間隔（月数）
 * @param targetYearMonth 対象月（YYYY-MM）
 * @returns boolean
 */
export function isTemplateActiveForMonth(
  startYearMonth: string,
  intervalMonths: number,
  targetYearMonth: string
): boolean {
  const diffMonths = monthsBetween(startYearMonth, targetYearMonth)
  return diffMonths >= 0 && diffMonths % intervalMonths === 0
}

/**
 * 指定日からN営業日前の日付を取得
 * @param date 基準日
 * @param n N営業日前
 * @returns Date
 */
export function subtractBusinessDays(date: Date, n: number): Date {
  const result = new Date(date)
  let count = 0
  
  while (count < n) {
    result.setDate(result.getDate() - 1)
    if (isBusinessDay(result)) {
      count++
    }
  }
  
  return result
}

/**
 * タスクの期限ステータスを判定
 * @param dueDate 期限日
 * @param today 今日の日付（テスト用にオプショナル）
 * @returns 'overdue' | 'today' | 'upcoming' | 'normal'
 */
export function getDueDateStatus(
  dueDate: Date,
  today: Date = new Date()
): 'overdue' | 'today' | 'upcoming' | 'normal' {
  // 日付のみで比較（時間を無視）
  const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  
  if (dueDateOnly < todayOnly) {
    return 'overdue'
  }
  
  if (dueDateOnly.getTime() === todayOnly.getTime()) {
    return 'today'
  }
  
  // 3営業日前かどうかをチェック
  const threeBizDaysBefore = subtractBusinessDays(dueDateOnly, 3)
  if (todayOnly >= threeBizDaysBefore) {
    return 'upcoming'
  }
  
  return 'normal'
}

/**
 * YYYY-MM形式の文字列を生成
 */
export function formatYearMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

/**
 * YYYY-MM-DD形式の文字列を生成
 */
export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/**
 * 今月のYYYY-MMを取得
 */
export function getCurrentYearMonth(): string {
  const now = new Date()
  return formatYearMonth(now.getFullYear(), now.getMonth() + 1)
}
