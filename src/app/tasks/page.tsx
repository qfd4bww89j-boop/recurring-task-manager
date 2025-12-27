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

interface Template {
  id: string
  title: string
}

export default function TasksPage() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth())
  const [tasks, setTasks] = useState<Task[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // フィルタ状態
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [templateFilter, setTemplateFilter] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)

      // タスク取得
      let url = `/api/tasks?yearMonth=${selectedMonth}`
      if (statusFilter) url += `&status=${statusFilter}`
      if (templateFilter) url += `&templateId=${templateFilter}`

      const [tasksRes, templatesRes] = await Promise.all([
        fetch(url),
        fetch('/api/templates'),
      ])

      const tasksData = await tasksRes.json()
      const templatesData = await templatesRes.json()

      if (tasksData.success) {
        setTasks(tasksData.data)
      } else {
        setError(tasksData.error)
      }

      if (templatesData.success) {
        setTemplates(templatesData.data)
      }
    } catch (err) {
      setError('データの取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }, [selectedMonth, statusFilter, templateFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // ソート
  const sortedTasks = [...tasks].sort((a, b) => {
    const dateA = new Date(a.dueDate).getTime()
    const dateB = new Date(b.dueDate).getTime()
    return sortOrder === 'asc' ? dateA - dateB : dateB - dateA
  })

  // 統計
  const stats = {
    total: tasks.length,
    notStarted: tasks.filter((t) => t.status === TaskStatus.NOT_STARTED).length,
    inProgress: tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
    completed: tasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
    skipped: tasks.filter((t) => t.status === TaskStatus.SKIPPED).length,
  }

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">タスク一覧</h1>
        <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
      </div>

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

      {/* 統計 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          <p className="text-sm text-gray-500">全タスク</p>
        </div>
        <div className="bg-gray-50 rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-gray-600">{stats.notStarted}</p>
          <p className="text-sm text-gray-500">未着手</p>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
          <p className="text-sm text-gray-500">進行中</p>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
          <p className="text-sm text-gray-500">完了</p>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-yellow-600">{stats.skipped}</p>
          <p className="text-sm text-gray-500">スキップ</p>
        </div>
      </div>

      {/* フィルタ */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-600">状態:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border-gray-300 text-sm"
            >
              <option value="">すべて</option>
              {Object.values(TaskStatus).map((status) => (
                <option key={status} value={status}>
                  {TaskStatusLabel[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-600">テンプレート:</label>
            <select
              value={templateFilter}
              onChange={(e) => setTemplateFilter(e.target.value)}
              className="rounded-lg border-gray-300 text-sm"
            >
              <option value="">すべて</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-600">期限順:</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              className="rounded-lg border-gray-300 text-sm"
            >
              <option value="asc">早い順</option>
              <option value="desc">遅い順</option>
            </select>
          </div>

          <button
            onClick={() => {
              setStatusFilter('')
              setTemplateFilter('')
              setSortOrder('asc')
            }}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            リセット
          </button>
        </div>
      </div>

      {/* タスク一覧 */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : sortedTasks.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500 text-lg">タスクがありません</p>
          <p className="text-gray-400 mt-2">
            ダッシュボードの「タスク生成」ボタンからタスクを生成できます
          </p>
          <Link
            href="/"
            className="inline-block mt-4 text-blue-600 hover:text-blue-800"
          >
            ダッシュボードへ
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  タスク
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状態
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  期限
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  テンプレート
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedTasks.map((task) => {
                const isCompleted =
                  task.status === TaskStatus.COMPLETED || task.status === TaskStatus.SKIPPED

                return (
                  <tr
                    key={task.id}
                    className={`hover:bg-gray-50 ${isCompleted ? 'opacity-60' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <Link href={`/tasks/${task.id}`} className="block">
                        <div
                          className={`font-medium ${
                            isCompleted ? 'line-through text-gray-500' : 'text-gray-900'
                          }`}
                        >
                          {task.title}
                        </div>
                        {task.description && (
                          <div className="text-sm text-gray-500 truncate max-w-md">
                            {task.description}
                          </div>
                        )}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <TaskStatusBadge status={task.status} size="sm" />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <DueDateBadge dueDate={task.dueDate} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {task.template?.title || '-'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
