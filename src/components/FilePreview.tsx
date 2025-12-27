'use client'

import { useState, useEffect } from 'react'
import { isPreviewable } from '@/types'

interface FilePreviewProps {
  attachmentId: string
  originalName: string
  mimeType: string
  onClose: () => void
}

export default function FilePreview({
  attachmentId,
  originalName,
  mimeType,
  onClose,
}: FilePreviewProps) {
  const [content, setContent] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const previewUrl = `/api/attachments/${attachmentId}?action=preview`
  const downloadUrl = `/api/attachments/${attachmentId}?action=download`

  useEffect(() => {
    // テキスト系ファイルの場合は内容を取得
    if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      fetch(previewUrl)
        .then((res) => {
          if (!res.ok) throw new Error('ファイルの取得に失敗しました')
          return res.text()
        })
        .then(setContent)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [attachmentId, mimeType, previewUrl])

  const canPreview = isPreviewable(mimeType)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl max-h-[90vh] w-full mx-4 flex flex-col">
        {/* ヘッダー */}
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold truncate">{originalName}</h3>
          <div className="flex items-center space-x-2">
            <a
              href={downloadUrl}
              download={originalName}
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              ダウンロード
            </a>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* コンテンツ */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-red-500">{error}</p>
            </div>
          ) : !canPreview ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-lg font-medium mb-2">プレビュー不可</p>
              <p className="text-sm">このファイル形式はプレビューできません。</p>
              <p className="text-sm">ダウンロードしてご確認ください。</p>
            </div>
          ) : mimeType === 'application/pdf' ? (
            <iframe
              src={previewUrl}
              className="w-full h-[70vh] border-0"
              title={originalName}
            />
          ) : mimeType.startsWith('image/') ? (
            <div className="flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={originalName}
                className="max-w-full max-h-[70vh] object-contain"
              />
            </div>
          ) : (mimeType === 'text/plain' || mimeType === 'text/markdown') && content !== null ? (
            <pre className="whitespace-pre-wrap font-mono text-sm bg-gray-50 p-4 rounded-lg">
              {content}
            </pre>
          ) : (
            <p className="text-gray-500">プレビューを読み込めませんでした</p>
          )}
        </div>
      </div>
    </div>
  )
}
