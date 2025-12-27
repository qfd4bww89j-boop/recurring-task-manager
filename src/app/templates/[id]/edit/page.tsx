'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import TemplateForm from '@/components/TemplateForm'
import { RuleTypeType, IntervalMonthsType } from '@/types'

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
  attachments: {
    attachment: {
      id: string
      originalName: string
      mimeType: string
      size: number
    }
  }[]
}

export default function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [template, setTemplate] = useState<Template | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        const res = await fetch(`/api/templates/${id}`)
        const data = await res.json()
        if (data.success) {
          setTemplate(data.data)
        } else {
          setError(data.error)
        }
      } catch (err) {
        setError('テンプレートの取得に失敗しました')
      } finally {
        setLoading(false)
      }
    }

    fetchTemplate()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error || !template) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">{error || 'テンプレートが見つかりません'}</p>
        <button
          onClick={() => router.back()}
          className="mt-4 text-blue-600 hover:text-blue-800"
        >
          戻る
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">テンプレート編集</h1>
      <TemplateForm templateId={id} initialData={template} />
    </div>
  )
}
