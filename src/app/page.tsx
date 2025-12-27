'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { getCurrentYearMonth, getDueDateStatus } from '@/lib/business-days'
import { TaskStatus, TaskStatusLabel, TaskStatusType } from '@/types'
import TaskStatusBadge from '@/components/TaskStatusBadge'
import DueDateBadge from '@/components/DueDateBadge'
import { MonthNavigator } from '@/components/YearMonthPicker'

interface Task {
  id: string
  title: string
  description: string | null
  targetYearMonth: string
  dueDate: string
  status: TaskStatusType
  completedAt: string | null
  template: {
    id: string
    title: string
  }
}

interface GenerateResult {
  targetYearMonth: string
  created: number
  skipped: number
  errors: number
}

export default function Dashboard() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth())
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [generateResult, setGenerateResult] = useState<GenerateResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/tasks?yearMonth=${selectedMonth}`)
      const data = await res.json()
      if (data.success) {
        setTasks(data.data)
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('タスクの取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }, [selectedMonth])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const generateTasks = async () => {
    try {
      setGenerating(true)
      setGenerateResult(null)
      const res = await fetch('/api/tasks/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetYearMonth: selectedMonth }),
      })
      const data = await res.json()
      if (data.success) {
        setGenerateResult(data.data)
        fetchTasks()
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('タスクの生成に失敗しました')
    } finally {
      setGenerating(false)
    }
  }

  // タスクの分類
  const incompleteTasks = tasks.filter(
    (t) => t.status !== TaskStatus.COMPLETED && t.status !== TaskStatus.SKIPPED
  )
  const completedTasks = tasks.filter(
    (t) => t.status === TaskStatus.COMPLETED || t.status === TaskStatus.SKIPPED
  )

  // 期限ステータスでソート（超過 → 当日 → 間近 → 通常）
  const sortByDueDateStatus = (a: Task, b: Task) => {
    const statusOrder = { overdue: 0, today: 1, upcoming: 2, normal: 3 }
    const statusA = getDueDateStatus(new Date(a.dueDate))
    const statusB = getDueDateStatus(new Date(b.dueDate))
    return statusOrder[statusA] - statusOrder[statusB]
  }

  const sortedIncompleteTasks = [...incompleteTasks].sort(sortByDueDateStatus)

  // 統計
  const stats = {
    total: tasks.length,
    incomplete: incompleteTasks.length,
    completed: completedTasks.length,
    overdue: incompleteTasks.filter((t) => getDueDateStatus(new Date(t.dueDate)) === 'overdue').length,
    today: incompleteTasks.filter((t) => getDueDateStatus(new Date(t.dueDate)) === 'today').length,
    upcoming: incompleteTasks.filter((t) => getDueDateStatus(new Date(t.dueDate)) === 'upcoming').length,
  }

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
        <div className="flex items-center space-x-4">
          <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
          <button
            onClick={generateTasks}
            disabled={generating}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {generating ? '生成中...' : 'タスク生成'}
          </button>
        </div>
      </div>

      {/* 生成結果 */}
      {generateResult && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <span className="text-blue-500 mr-2">ℹ️</span>
            <div>
              <p className="font-medium text-blue-800">
                {generateResult.targetYearMonth} のタスク生成完了
              </p>
              <p className="text-sm text-blue-600">
                生成: {generateResult.created}件 / スキップ: {generateResult.skipped}件
                {generateResult.errors > 0 && ` / エラー: ${generateResult.errors}件`}
              </p>
            </div>
            <button
              onClick={() => setGenerateResult(null)}
              className="ml-auto text-blue-400 hover:text-blue-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* エラー表示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <span className="text-red-500 mr-2">⚠️</span>
            <p className="text-red-800">{error}</p>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 統計カード */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="期限超過"
          value={stats.overdue}
          icon="🚨"
          bgColor="bg-red-50"
          textColor="text-red-600"
          borderColor="border-red-200"
        />
        <StatCard
          label="本日期限"
          value={stats.today}
          icon="⚠️"
          bgColor="bg-orange-50"
          textColor="text-orange-600"
          borderColor="border-orange-200"
        />
        <StatCard
          label="期限間近"
          value={stats.upcoming}
          icon="📢"
          bgColor="bg-yellow-50"
          textColor="text-yellow-600"
          borderColor="border-yellow-200"
        />
        <StatCard
          label="完了済み"
          value={`${stats.completed}/${stats.total}`}
          icon="✅"
          bgColor="bg-green-50"
          textColor="text-green-600"
          borderColor="border-green-200"
        />
      </div>

      {/* タスク一覧 */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500 text-lg">
            {selectedMonth} のタスクはありません
          </p>
          <p className="text-gray-400 mt-2">
            「タスク生成」ボタンでテンプレートからタスクを生成できます
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 未完了タスク */}
          {sortedIncompleteTasks.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-800 mb-3">
                未完了タスク ({incompleteTasks.length})
              </h2>
              <div className="bg-white rounded-lg shadow divide-y">
                {sortedIncompleteTasks.map((task) => (
                  <TaskListItem key={task.id} task={task} />
                ))}
              </div>
            </section>
          )}

          {/* 完了済みタスク */}
          {completedTasks.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-800 mb-3">
                完了済み ({completedTasks.length})
              </h2>
              <div className="bg-white rounded-lg shadow divide-y opacity-75">
                {completedTasks.map((task) => (
                  <TaskListItem key={task.id} task={task} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  bgColor,
  textColor,
  borderColor,
}: {
  label: string
  value: number | string
  icon: string
  bgColor: string
  textColor: string
  borderColor: string
}) {
  return (
    <div className={`${bgColor} ${borderColor} border rounded-lg p-4`}>
      <div className="flex items-center justify-between">
        <span className="text-2xl">{icon}</span>
        <span className={`text-2xl font-bold ${textColor}`}>{value}</span>
      </div>
      <p className={`text-sm mt-1 ${textColor}`}>{label}</p>
    </div>
  )
}

function TaskListItem({ task }: { task: Task }) {
  const isCompleted = task.status === TaskStatus.COMPLETED || task.status === TaskStatus.SKIPPED

  return (
    <Link
      href={`/tasks/${task.id}`}
      className={`block p-4 hover:bg-gray-50 transition-colors ${isCompleted ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className={`font-medium truncate ${isCompleted ? 'line-through text-gray-500' : 'text-gray-900'}`}>
              {task.title}
            </h3>
            <TaskStatusBadge status={task.status} size="sm" />
          </div>
          {task.description && (
            <p className="text-sm text-gray-500 truncate">{task.description}</p>
          )}
        </div>
        <div className="flex-shrink-0">
          <DueDateBadge dueDate={task.dueDate} />
        </div>
      </div>
    </Link>
  )
}
