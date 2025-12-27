'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { RuleTypeLabel, IntervalMonthsLabel, RuleTypeType, IntervalMonthsType } from '@/types'

interface Template {
  id: string
  title: string
  description: string | null
  active: boolean
  ruleType: RuleTypeType
  dayOfMonth: number | null
  bizDayNth: number | null
  intervalMonths: IntervalMonthsType
  startYearMonth: string
  createdAt: string
  attachments: {
    attachment: {
      id: string
      originalName: string
    }
  }[]
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const fetchTemplates = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/templates')
      const data = await res.json()
      if (data.success) {
        setTemplates(data.data)
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('テンプレートの取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [])

  const deleteTemplate = async (id: string) => {
    if (!confirm('このテンプレートを削除しますか？\n関連するタスクも削除されます。')) {
      return
    }

    try {
      setDeleting(id)
      const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        setTemplates((prev) => prev.filter((t) => t.id !== id))
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('テンプレートの削除に失敗しました')
    } finally {
      setDeleting(null)
    }
  }

  const getDueDateDescription = (template: Template) => {
    if (template.ruleType === 'MONTHLY_DATE' && template.dayOfMonth) {
      return `毎月 ${template.dayOfMonth}日`
    }
    if (template.ruleType === 'MONTHLY_BIZDAY' && template.bizDayNth) {
      return `毎月 第${template.bizDayNth}営業日`
    }
    return '-'
  }

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">テンプレート管理</h1>
        <Link
          href="/templates/new"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          + 新規作成
        </Link>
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

      {/* テンプレート一覧 */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500 text-lg">テンプレートがありません</p>
          <p className="text-gray-400 mt-2">
            「新規作成」ボタンから定例タスクのテンプレートを作成してください
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  タイトル
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  期限ルール
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  繰り返し
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  起点月
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  添付
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状態
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {templates.map((template) => (
                <tr key={template.id} className={!template.active ? 'bg-gray-50 opacity-60' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="font-medium text-gray-900">{template.title}</div>
                      {template.description && (
                        <div className="text-sm text-gray-500 truncate max-w-xs">
                          {template.description}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {getDueDateDescription(template)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {IntervalMonthsLabel[template.intervalMonths]}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {template.startYearMonth}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {template.attachments.length > 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                        📎 {template.attachments.length}件
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        template.active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {template.active ? '有効' : '無効'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <Link
                      href={`/templates/${template.id}/edit`}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      編集
                    </Link>
                    <button
                      onClick={() => deleteTemplate(template.id)}
                      disabled={deleting === template.id}
                      className="text-red-600 hover:text-red-900 disabled:opacity-50"
                    >
                      {deleting === template.id ? '削除中...' : '削除'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
