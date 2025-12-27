import { NextRequest, NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { prisma } from '@/lib/prisma'
import {
  MAX_FILE_SIZE,
  sanitizeFileName,
  isAllowedExtension,
  isAllowedMimeType,
  isAllowedFileSize,
} from '@/lib/file-utils'

// 添付ファイル一覧取得
export async function GET() {
  try {
    const attachments = await prisma.attachment.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ success: true, data: attachments })
  } catch (error) {
    console.error('Failed to fetch attachments:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 添付ファイルアップロード（Vercel Blob）
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const templateId = formData.get('templateId') as string | null

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'ファイルが指定されていません' },
        { status: 400 }
      )
    }

    // ファイル検証
    const sanitizedName = sanitizeFileName(file.name)
    
    if (!isAllowedExtension(sanitizedName)) {
      return NextResponse.json(
        { success: false, error: '許可されていないファイル形式です' },
        { status: 400 }
      )
    }

    if (!isAllowedMimeType(file.type)) {
      return NextResponse.json(
        { success: false, error: '許可されていないファイル形式です' },
        { status: 400 }
      )
    }

    if (!isAllowedFileSize(file.size)) {
      return NextResponse.json(
        { success: false, error: `ファイルサイズは${MAX_FILE_SIZE / 1024 / 1024}MB以下にしてください` },
        { status: 400 }
      )
    }

    // Vercel Blobにアップロード
    const blob = await put(sanitizedName, file, {
      access: 'public',
      addRandomSuffix: true,
    })

    // DBに登録
    const attachment = await prisma.attachment.create({
      data: {
        originalName: sanitizedName,
        blobUrl: blob.url,
        mimeType: file.type,
        size: file.size,
      },
    })

    // テンプレートとの関連付け
    if (templateId) {
      const template = await prisma.template.findUnique({
        where: { id: templateId },
      })

      if (template) {
        await prisma.templateAttachment.create({
          data: {
            templateId,
            attachmentId: attachment.id,
          },
        })
      }
    }

    return NextResponse.json({ success: true, data: attachment }, { status: 201 })
  } catch (error) {
    console.error('Failed to upload attachment:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルのアップロードに失敗しました' },
      { status: 500 }
    )
  }
}
