'use client'

import { getCurrentYearMonth, formatYearMonth } from '@/lib/business-days'

interface YearMonthPickerProps {
  value: string
  onChange: (value: string) => void
  label?: string
  required?: boolean
  className?: string
}

export default function YearMonthPicker({
  value,
  onChange,
  label,
  required = false,
  className = '',
}: YearMonthPickerProps) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <input
        type="month"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
      />
    </div>
  )
}

interface MonthNavigatorProps {
  value: string
  onChange: (value: string) => void
}

export function MonthNavigator({ value, onChange }: MonthNavigatorProps) {
  const [year, month] = value.split('-').map(Number)

  const goToPrevious = () => {
    if (month === 1) {
      onChange(formatYearMonth(year - 1, 12))
    } else {
      onChange(formatYearMonth(year, month - 1))
    }
  }

  const goToNext = () => {
    if (month === 12) {
      onChange(formatYearMonth(year + 1, 1))
    } else {
      onChange(formatYearMonth(year, month + 1))
    }
  }

  const goToCurrentMonth = () => {
    onChange(getCurrentYearMonth())
  }

  const displayText = `${year}年${month}月`

  return (
    <div className="flex items-center space-x-2">
      <button
        onClick={goToPrevious}
        className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        title="前月"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      
      <div className="flex items-center space-x-2">
        <input
          type="month"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
        />
        <span className="font-semibold text-lg hidden sm:inline">{displayText}</span>
      </div>

      <button
        onClick={goToNext}
        className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        title="次月"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <button
        onClick={goToCurrentMonth}
        className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
      >
        今月
      </button>
    </div>
  )
}
