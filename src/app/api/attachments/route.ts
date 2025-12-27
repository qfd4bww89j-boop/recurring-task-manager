import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import { prisma } from '@/lib/prisma'
import {
  UPLOAD_DIR,
  generateStoredName,
  sanitizeFileName,
  validateFile,
  getSafeFilePath,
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

// 添付ファイルアップロード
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
    const validation = validateFile(sanitizedName, file.type, file.size)
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      )
    }

    // アップロードディレクトリの作成
    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true })
    }

    // ファイル保存
    const storedName = generateStoredName(sanitizedName)
    const storedPath = getSafeFilePath(storedName)
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(storedPath, buffer)

    // DBに登録
    const attachment = await prisma.attachment.create({
      data: {
        originalName: sanitizedName,
        storedName,
        storedPath,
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
