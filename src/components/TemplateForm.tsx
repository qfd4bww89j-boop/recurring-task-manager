'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  RuleType,
  RuleTypeLabel,
  IntervalMonths,
  IntervalMonthsLabel,
  RuleTypeType,
  IntervalMonthsType,
  isPreviewable,
} from '@/types'
import { getCurrentYearMonth } from '@/lib/business-days'
import YearMonthPicker from '@/components/YearMonthPicker'
import FilePreview from '@/components/FilePreview'

interface Attachment {
  id: string
  originalName: string
  mimeType: string
  size: number
}

interface TemplateFormProps {
  templateId?: string
  initialData?: {
    title: string
    description: string | null
    active: boolean
    ruleType: RuleTypeType
    dayOfMonth: number | null
    bizDayNth: number | null
    intervalMonths: IntervalMonthsType
    startYearMonth: string
    attachments?: { attachment: Attachment }[]
  }
}

export default function TemplateForm({ templateId, initialData }: TemplateFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    active: initialData?.active ?? true,
    ruleType: initialData?.ruleType || RuleType.MONTHLY_DATE,
    dayOfMonth: initialData?.dayOfMonth || 10,
    bizDayNth: initialData?.bizDayNth || 5,
    intervalMonths: initialData?.intervalMonths || 1,
    startYearMonth: initialData?.startYearMonth || getCurrentYearMonth(),
  })

  const [attachments, setAttachments] = useState<Attachment[]>(
    initialData?.attachments?.map((a) => a.attachment) || []
  )
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    try {
      setSaving(true)

      const payload = {
        title: formData.title,
        description: formData.description || null,
        active: formData.active,
        ruleType: formData.ruleType,
        dayOfMonth: formData.ruleType === RuleType.MONTHLY_DATE ? formData.dayOfMonth : null,
        bizDayNth: formData.ruleType === RuleType.MONTHLY_BIZDAY ? formData.bizDayNth : null,
        intervalMonths: formData.intervalMonths,
        startYearMonth: formData.startYearMonth,
      }

      const url = templateId ? `/api/templates/${templateId}` : '/api/templates'
      const method = templateId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (data.success) {
        router.push('/templates')
        router.refresh()
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !templateId) return

    setError(null)
    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch(`/api/templates/${templateId}/attachments`, {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (data.success) {
        setAttachments((prev) => [...prev, data.data])
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('ファイルのアップロードに失敗しました')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!templateId) return
    if (!confirm('この添付ファイルを削除しますか？')) return

    try {
      const res = await fetch(
        `/api/templates/${templateId}/attachments?attachmentId=${attachmentId}&deleteFile=true`,
        { method: 'DELETE' }
      )

      const data = await res.json()

      if (data.success) {
        setAttachments((prev) => prev.filter((a) => a.id !== attachmentId))
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('添付ファイルの削除に失敗しました')
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* エラー表示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <span className="text-red-500 mr-2">⚠️</span>
            <p className="text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-auto text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 基本情報 */}
      <div className="bg-white rounded-lg shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">基本情報</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            タイトル <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            placeholder="例：月次売上報告書作成"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">説明</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            placeholder="タスクの詳細な説明や注意事項を記入"
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="active"
            checked={formData.active}
            onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="active" className="ml-2 text-sm text-gray-700">
            有効（無効にするとタスク生成対象から除外されます）
          </label>
        </div>
      </div>

      {/* 期限ルール */}
      <div className="bg-white rounded-lg shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">期限ルール</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            期限日の決め方 <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.ruleType}
            onChange={(e) => setFormData({ ...formData, ruleType: e.target.value as RuleTypeType })}
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            {Object.entries(RuleTypeLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {formData.ruleType === RuleType.MONTHLY_DATE && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              毎月の日付 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center">
              <input
                type="number"
                min={1}
                max={31}
                value={formData.dayOfMonth}
                onChange={(e) =>
                  setFormData({ ...formData, dayOfMonth: parseInt(e.target.value) || 1 })
                }
                required
                className="w-20 rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
              <span className="ml-2 text-gray-600">日</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              ※ 月末より大きい日を指定した場合は、その月の最終日になります
            </p>
          </div>
        )}

        {formData.ruleType === RuleType.MONTHLY_BIZDAY && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              第N営業日 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center">
              <span className="mr-2 text-gray-600">第</span>
              <input
                type="number"
                min={1}
                max={23}
                value={formData.bizDayNth}
                onChange={(e) =>
                  setFormData({ ...formData, bizDayNth: parseInt(e.target.value) || 1 })
                }
                required
                className="w-20 rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
              <span className="ml-2 text-gray-600">営業日</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              ※ 営業日＝土日を除いた平日。祝日は営業日としてカウントします
            </p>
          </div>
        )}
      </div>

      {/* 繰り返し設定 */}
      <div className="bg-white rounded-lg shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">繰り返し設定</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            繰り返し間隔 <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.intervalMonths}
            onChange={(e) =>
              setFormData({ ...formData, intervalMonths: parseInt(e.target.value) as IntervalMonthsType })
            }
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            {IntervalMonths.map((interval) => (
              <option key={interval} value={interval}>
                {IntervalMonthsLabel[interval]}
              </option>
            ))}
          </select>
        </div>

        <YearMonthPicker
          value={formData.startYearMonth}
          onChange={(value) => setFormData({ ...formData, startYearMonth: value })}
          label="起点月"
          required
        />
        <p className="text-sm text-gray-500">
          ※ この月を起点に、繰り返し間隔ごとにタスクが生成されます
        </p>
      </div>

      {/* 添付ファイル（編集時のみ） */}
      {templateId && (
        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">添付マニュアル</h2>

          {/* アップロード */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">ファイルを追加</label>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              disabled={uploading}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.doc,.docx,.xls,.xlsx"
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-medium
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100
                disabled:opacity-50"
            />
            <p className="text-xs text-gray-500 mt-1">
              対応形式：PDF, 画像(PNG/JPG/WebP/GIF), テキスト(TXT/MD), Office(DOC/DOCX/XLS/XLSX) / 最大20MB
            </p>
          </div>

          {/* ファイル一覧 */}
          {attachments.length > 0 && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">添付済みファイル</label>
              <ul className="divide-y border rounded-lg">
                {attachments.map((attachment) => (
                  <li
                    key={attachment.id}
                    className="flex items-center justify-between p-3 hover:bg-gray-50"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <span className="text-xl">
                        {attachment.mimeType === 'application/pdf'
                          ? '📄'
                          : attachment.mimeType.startsWith('image/')
                          ? '🖼️'
                          : '📎'}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {attachment.originalName}
                        </p>
                        <p className="text-xs text-gray-500">{formatFileSize(attachment.size)}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      {isPreviewable(attachment.mimeType) && (
                        <button
                          type="button"
                          onClick={() => setPreviewAttachment(attachment)}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          プレビュー
                        </button>
                      )}
                      <a
                        href={`/api/attachments/${attachment.id}?action=download`}
                        download={attachment.originalName}
                        className="text-sm text-gray-600 hover:text-gray-800"
                      >
                        DL
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttachment(attachment.id)}
                        className="text-sm text-red-600 hover:text-red-800"
                      >
                        削除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 送信ボタン */}
      <div className="flex justify-end space-x-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
        >
          キャンセル
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? '保存中...' : templateId ? '更新' : '作成'}
        </button>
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
    </form>
  )
}
