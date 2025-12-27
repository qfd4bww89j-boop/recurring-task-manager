import {
  isBusinessDay,
  getNthBusinessDay,
  getMonthlyDate,
  monthsBetween,
  isTemplateActiveForMonth,
  subtractBusinessDays,
  getDueDateStatus,
  formatYearMonth,
  formatDate,
  getCurrentYearMonth,
} from '../lib/business-days'

describe('isBusinessDay', () => {
  test('平日（月曜日）は営業日', () => {
    const monday = new Date(2025, 0, 6) // 2025-01-06 月曜日
    expect(isBusinessDay(monday)).toBe(true)
  })

  test('平日（金曜日）は営業日', () => {
    const friday = new Date(2025, 0, 10) // 2025-01-10 金曜日
    expect(isBusinessDay(friday)).toBe(true)
  })

  test('土曜日は非営業日', () => {
    const saturday = new Date(2025, 0, 4) // 2025-01-04 土曜日
    expect(isBusinessDay(saturday)).toBe(false)
  })

  test('日曜日は非営業日', () => {
    const sunday = new Date(2025, 0, 5) // 2025-01-05 日曜日
    expect(isBusinessDay(sunday)).toBe(false)
  })
})

describe('getNthBusinessDay', () => {
  test('2025年1月の第1営業日は1月2日（1日は水曜日だが、カウント開始）', () => {
    // 2025-01-01 は水曜日
    const result = getNthBusinessDay(2025, 1, 1)
    expect(result.getFullYear()).toBe(2025)
    expect(result.getMonth()).toBe(0) // 0-indexed
    expect(result.getDate()).toBe(1)
  })

  test('2025年1月の第5営業日は1月7日', () => {
    // 1/1(水), 1/2(木), 1/3(金), 1/6(月), 1/7(火)
    const result = getNthBusinessDay(2025, 1, 5)
    expect(result.getDate()).toBe(7)
  })

  test('2025年1月の第10営業日は1月14日', () => {
    // 営業日: 1,2,3,6,7,8,9,10,13,14
    const result = getNthBusinessDay(2025, 1, 10)
    expect(result.getDate()).toBe(14)
  })

  test('月内営業日数を超える場合は最終営業日を返す', () => {
    // 2025年1月は23営業日。50営業日を指定しても最終営業日を返す
    const result = getNthBusinessDay(2025, 1, 50)
    expect(result.getDate()).toBe(31) // 1/31は金曜日
  })

  test('2025年2月の第20営業日は最終営業日（2/28）になる', () => {
    // 2025年2月は20営業日程度
    const result = getNthBusinessDay(2025, 2, 25)
    expect(result.getDate()).toBe(28) // 2/28は金曜日
  })

  test('nth が 0 以下の場合はエラー', () => {
    expect(() => getNthBusinessDay(2025, 1, 0)).toThrow()
  })
})

describe('getMonthlyDate', () => {
  test('通常の日付を取得', () => {
    const result = getMonthlyDate(2025, 1, 15)
    expect(result.getFullYear()).toBe(2025)
    expect(result.getMonth()).toBe(0)
    expect(result.getDate()).toBe(15)
  })

  test('月末より大きい日付を指定すると月末日を返す（2月）', () => {
    const result = getMonthlyDate(2025, 2, 31)
    expect(result.getDate()).toBe(28) // 2025年は平年
  })

  test('月末より大きい日付を指定すると月末日を返す（4月）', () => {
    const result = getMonthlyDate(2025, 4, 31)
    expect(result.getDate()).toBe(30)
  })

  test('うるう年の2月29日', () => {
    const result = getMonthlyDate(2024, 2, 29)
    expect(result.getDate()).toBe(29)
  })
})

describe('monthsBetween', () => {
  test('同じ月の差は0', () => {
    expect(monthsBetween('2025-01', '2025-01')).toBe(0)
  })

  test('1ヶ月後', () => {
    expect(monthsBetween('2025-01', '2025-02')).toBe(1)
  })

  test('12ヶ月後（1年後）', () => {
    expect(monthsBetween('2025-01', '2026-01')).toBe(12)
  })

  test('6ヶ月後', () => {
    expect(monthsBetween('2025-01', '2025-07')).toBe(6)
  })

  test('年をまたぐ計算', () => {
    expect(monthsBetween('2024-10', '2025-03')).toBe(5)
  })

  test('過去の月との差（負の値）', () => {
    expect(monthsBetween('2025-06', '2025-01')).toBe(-5)
  })
})

describe('isTemplateActiveForMonth', () => {
  describe('毎月（intervalMonths = 1）', () => {
    test('起点月と同じ月は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 1, '2025-01')).toBe(true)
    })

    test('1ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 1, '2025-02')).toBe(true)
    })

    test('起点月より前は対象外', () => {
      expect(isTemplateActiveForMonth('2025-03', 1, '2025-01')).toBe(false)
    })
  })

  describe('四半期（intervalMonths = 3）', () => {
    test('起点月は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 3, '2025-01')).toBe(true)
    })

    test('3ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 3, '2025-04')).toBe(true)
    })

    test('6ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 3, '2025-07')).toBe(true)
    })

    test('1ヶ月後は対象外', () => {
      expect(isTemplateActiveForMonth('2025-01', 3, '2025-02')).toBe(false)
    })

    test('2ヶ月後は対象外', () => {
      expect(isTemplateActiveForMonth('2025-01', 3, '2025-03')).toBe(false)
    })
  })

  describe('半期（intervalMonths = 6）', () => {
    test('起点月は対象', () => {
      expect(isTemplateActiveForMonth('2025-04', 6, '2025-04')).toBe(true)
    })

    test('6ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-04', 6, '2025-10')).toBe(true)
    })

    test('12ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-04', 6, '2026-04')).toBe(true)
    })

    test('3ヶ月後は対象外', () => {
      expect(isTemplateActiveForMonth('2025-04', 6, '2025-07')).toBe(false)
    })
  })

  describe('年次（intervalMonths = 12）', () => {
    test('起点月は対象', () => {
      expect(isTemplateActiveForMonth('2025-03', 12, '2025-03')).toBe(true)
    })

    test('12ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-03', 12, '2026-03')).toBe(true)
    })

    test('24ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-03', 12, '2027-03')).toBe(true)
    })

    test('6ヶ月後は対象外', () => {
      expect(isTemplateActiveForMonth('2025-03', 12, '2025-09')).toBe(false)
    })
  })

  describe('9ヶ月ごと（intervalMonths = 9）', () => {
    test('起点月は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 9, '2025-01')).toBe(true)
    })

    test('9ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 9, '2025-10')).toBe(true)
    })

    test('18ヶ月後は対象', () => {
      expect(isTemplateActiveForMonth('2025-01', 9, '2026-07')).toBe(true)
    })

    test('3ヶ月後は対象外', () => {
      expect(isTemplateActiveForMonth('2025-01', 9, '2025-04')).toBe(false)
    })
  })
})

describe('subtractBusinessDays', () => {
  test('3営業日前（週をまたがない）', () => {
    const friday = new Date(2025, 0, 10) // 金曜日
    const result = subtractBusinessDays(friday, 3)
    expect(result.getDate()).toBe(7) // 火曜日
  })

  test('3営業日前（週末をまたぐ）', () => {
    const tuesday = new Date(2025, 0, 7) // 火曜日
    const result = subtractBusinessDays(tuesday, 3)
    expect(result.getDate()).toBe(2) // 前週木曜日
  })

  test('0営業日前は同じ日', () => {
    const date = new Date(2025, 0, 10)
    const result = subtractBusinessDays(date, 0)
    expect(result.getDate()).toBe(10)
  })
})

describe('getDueDateStatus', () => {
  const today = new Date(2025, 0, 10) // 2025-01-10 金曜日

  test('期限超過', () => {
    const dueDate = new Date(2025, 0, 8)
    expect(getDueDateStatus(dueDate, today)).toBe('overdue')
  })

  test('本日期限', () => {
    const dueDate = new Date(2025, 0, 10)
    expect(getDueDateStatus(dueDate, today)).toBe('today')
  })

  test('期限間近（3営業日以内）', () => {
    const dueDate = new Date(2025, 0, 14) // 3営業日後（月曜は祝日でも営業日扱い）
    expect(getDueDateStatus(dueDate, today)).toBe('upcoming')
  })

  test('通常（3営業日より先）', () => {
    const dueDate = new Date(2025, 0, 20) // かなり先
    expect(getDueDateStatus(dueDate, today)).toBe('normal')
  })
})

describe('formatYearMonth', () => {
  test('通常の変換', () => {
    expect(formatYearMonth(2025, 1)).toBe('2025-01')
  })

  test('2桁の月', () => {
    expect(formatYearMonth(2025, 12)).toBe('2025-12')
  })

  test('1桁の月はゼロパディング', () => {
    expect(formatYearMonth(2025, 3)).toBe('2025-03')
  })
})

describe('formatDate', () => {
  test('日付のフォーマット', () => {
    const date = new Date(2025, 0, 15)
    expect(formatDate(date)).toBe('2025-01-15')
  })

  test('1桁の日付はゼロパディング', () => {
    const date = new Date(2025, 5, 5)
    expect(formatDate(date)).toBe('2025-06-05')
  })
})

describe('getCurrentYearMonth', () => {
  test('現在の年月を返す', () => {
    const result = getCurrentYearMonth()
    expect(result).toMatch(/^\d{4}-\d{2}$/)
  })
})
