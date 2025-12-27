'use client'

import TemplateForm from '@/components/TemplateForm'

export default function NewTemplatePage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">テンプレート新規作成</h1>
      <TemplateForm />
    </div>
  )
}
