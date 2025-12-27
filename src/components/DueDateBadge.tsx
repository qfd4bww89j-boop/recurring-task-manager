'use client'

import { DueDateStatus } from '@/types'
import { getDueDateStatus } from '@/lib/business-days'

interface DueDateBadgeProps {
  dueDate: Date | string
  today?: Date
  showDate?: boolean
}

const statusConfig: Record<DueDateStatus, { bg: string; text: string; label: string; icon: string }> = {
  overdue: {
    bg: 'bg-red-100',
    text: 'text-red-800',
    label: '期限超過',
    icon: '🚨',
  },
  today: {
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    label: '本日期限',
    icon: '⚠️',
  },
  upcoming: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-800',
    label: '期限間近',
    icon: '📢',
  },
  normal: {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    label: '',
    icon: '',
  },
}

export default function DueDateBadge({ dueDate, today, showDate = true }: DueDateBadgeProps) {
  const date = typeof dueDate === 'string' ? new Date(dueDate) : dueDate
  const status = getDueDateStatus(date, today)
  const config = statusConfig[status]

  const formattedDate = date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  if (status === 'normal') {
    return showDate ? (
      <span className="text-gray-600">{formattedDate}</span>
    ) : null
  }

  return (
    <div className="flex items-center space-x-2">
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium ${config.bg} ${config.text}`}
      >
        <span className="mr-1">{config.icon}</span>
        {config.label}
      </span>
      {showDate && <span className="text-gray-600">{formattedDate}</span>}
    </div>
  )
}

export function DueDateIndicator({ dueDate, today }: { dueDate: Date | string; today?: Date }) {
  const date = typeof dueDate === 'string' ? new Date(dueDate) : dueDate
  const status = getDueDateStatus(date, today)

  if (status === 'normal') return null

  const config = statusConfig[status]

  return (
    <span
      className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${config.bg.replace('100', '500')}`}
      title={config.label}
    />
  )
}
