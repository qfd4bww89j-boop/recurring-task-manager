'use client'

import { TaskStatusType, TaskStatusLabel, TaskStatus } from '@/types'

interface TaskStatusBadgeProps {
  status: TaskStatusType
  size?: 'sm' | 'md' | 'lg'
}

const statusStyles: Record<TaskStatusType, string> = {
  NOT_STARTED: 'bg-gray-100 text-gray-800 border-gray-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-800 border-blue-300',
  COMPLETED: 'bg-green-100 text-green-800 border-green-300',
  SKIPPED: 'bg-yellow-100 text-yellow-800 border-yellow-300',
}

const sizeStyles = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
  lg: 'text-base px-3 py-1.5',
}

export default function TaskStatusBadge({ status, size = 'md' }: TaskStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${statusStyles[status]} ${sizeStyles[size]}`}
    >
      {TaskStatusLabel[status]}
    </span>
  )
}

export function TaskStatusSelect({
  value,
  onChange,
  disabled = false,
}: {
  value: TaskStatusType
  onChange: (status: TaskStatusType) => void
  disabled?: boolean
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as TaskStatusType)}
      disabled={disabled}
      className={`rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${
        disabled ? 'bg-gray-100 cursor-not-allowed' : ''
      }`}
    >
      {Object.values(TaskStatus).map((status) => (
        <option key={status} value={status}>
          {TaskStatusLabel[status]}
        </option>
      ))}
    </select>
  )
}
