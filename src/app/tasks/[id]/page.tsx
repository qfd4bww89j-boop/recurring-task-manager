'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { TaskStatus, TaskStatusLabel, TaskStatusType, isPreviewable } from '@/types'
import TaskStatusBadge, { TaskStatusSelect } from '@/components/TaskStatusBadge'
import DueDateBadge from '@/components/DueDateBadge'
import FilePreview from '@/components/FilePreview'

interface Attachment {
  id: string
  originalName: string
  mimeType: string
  size: number
}

interface Task {
  id: string
  title: string
  description: string | null
  targetYearMonth: string
  dueDate: string
  status: TaskStatusType
  completedAt: string | null
  createdAt: string
  template: {
    id: string
    title: string
    description: string | null
    attachments: {
      attachment: Attachment
    }[]
  }
}

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null)

  useEffect(() => {
    const fetchTask = async () => {
      try {
        const res = await fetch(`/api/tasks/${id}`)
        const data = await res.json()
        if (data.success) {
          setTask(data.data)
        } else {
          setError(data.error)
        }
      } catch (err) {
        setError('タスクの取得に失敗しました')
      } finally {
        setLoading(false)
      }
    }

    fetchTask()
  }, [id])

  const updateStatus = async (newStatus: TaskStatusType) => {
    if (!task) return

    try {
      setUpdating(true)
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      const data = await res.json()

      if (data.success) {
        setTask(data.data)
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('ステータスの更新に失敗しました')
    } finally {
      setUpdating(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error || !task) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">{error || 'タスクが見つかりません'}</p>
        <button
          onClick={() => router.back()}
          className="mt-4 text-blue-600 hover:text-blue-800"
        >
          戻る
        </button>
      </div>
    )
  }

  const attachments = task.template?.attachments?.map((a) => a.attachment) || []
  const isCompleted = task.status === TaskStatus.COMPLETED || task.status === TaskStatus.SKIPPED

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          戻る
        </button>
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

      {/* タスク情報 */}
      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1
              className={`text-2xl font-bold ${
                isCompleted ? 'line-through text-gray-500' : 'text-gray-900'
              }`}
            >
              {task.title}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              対象月: {task.targetYearMonth}
            </p>
          </div>
          <div className="flex-shrink-0">
            <DueDateBadge dueDate={task.dueDate} />
          </div>
        </div>

        {task.description && (
          <div>
            <h2 className="text-sm font-medium text-gray-700 mb-1">説明</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{task.description}</p>
          </div>
        )}

        {/* ステータス変更 */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-gray-700 mb-2">ステータス</h2>
              <div className="flex items-center space-x-4">
                <TaskStatusSelect
                  value={task.status}
                  onChange={updateStatus}
                  disabled={updating}
                />
                {updating && (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                )}
              </div>
            </div>

            {/* クイックアクション */}
            <div className="flex space-x-2">
              {task.status !== TaskStatus.COMPLETED && (
                <button
                  onClick={() => updateStatus(TaskStatus.COMPLETED)}
                  disabled={updating}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  完了にする
                </button>
              )}
              {task.status === TaskStatus.COMPLETED && (
                <button
                  onClick={() => updateStatus(TaskStatus.NOT_STARTED)}
                  disabled={updating}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
                >
                  未着手に戻す
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 完了日時 */}
        {task.completedAt && (
          <div className="text-sm text-gray-500">
            完了日時: {formatDateTime(task.completedAt)}
          </div>
        )}
      </div>

      {/* 添付マニュアル */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">
          添付マニュアル
        </h2>

        {attachments.length === 0 ? (
          <p className="text-gray-500">添付ファイルはありません</p>
        ) : (
          <ul className="divide-y border rounded-lg">
            {attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <span className="text-2xl">
                    {attachment.mimeType === 'application/pdf'
                      ? '📄'
                      : attachment.mimeType.startsWith('image/')
                      ? '🖼️'
                      : attachment.mimeType.includes('word') || attachment.mimeType.includes('document')
                      ? '📝'
                      : attachment.mimeType.includes('excel') || attachment.mimeType.includes('sheet')
                      ? '📊'
                      : '📎'}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{attachment.originalName}</p>
                    <p className="text-sm text-gray-500">{formatFileSize(attachment.size)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  {isPreviewable(attachment.mimeType) ? (
                    <button
                      onClick={() => setPreviewAttachment(attachment)}
                      className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                    >
                      プレビュー
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 bg-gray-100 text-gray-500 rounded-lg text-sm">
                      プレビュー不可
                    </span>
                  )}
                  <a
                    href={`/api/attachments/${attachment.id}?action=download`}
                    download={attachment.originalName}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    ダウンロード
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* テンプレートへのリンク */}
        <div className="mt-4 pt-4 border-t">
          <p className="text-sm text-gray-500">
            元テンプレート:{' '}
            <Link
              href={`/templates/${task.template.id}/edit`}
              className="text-blue-600 hover:text-blue-800"
            >
              {task.template.title}
            </Link>
          </p>
        </div>
      </div>

      {/* プレビューモーダル */}
      {previewAttachment && (
        <FilePreview
          attachmentId={previewAttachment.id}
          originalName={previewAttachment.originalName}
          mimeType={previewAttachment.mimeType}
          onClose={() => setPreviewAttachment(null)}
        />
      )}
    </div>
  )
}
