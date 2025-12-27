import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir, unlink } from 'fs/promises'
import { existsSync } from 'fs'
import { prisma } from '@/lib/prisma'
import {
  UPLOAD_DIR,
  generateStoredName,
  sanitizeFileName,
  validateFile,
  getSafeFilePath,
} from '@/lib/file-utils'

type Params = Promise<{ id: string }>

// テンプレートの添付ファイル一覧取得
export async function GET(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    
    const template = await prisma.template.findUnique({
      where: { id },
      include: {
        attachments: {
          include: {
            attachment: true,
          },
        },
      },
    })

    if (!template) {
      return NextResponse.json(
        { success: false, error: 'テンプレートが見つかりません' },
        { status: 404 }
      )
    }

    const attachments = template.attachments.map((ta) => ta.attachment)
    return NextResponse.json({ success: true, data: attachments })
  } catch (error) {
    console.error('Failed to fetch template attachments:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// テンプレートに添付ファイルをアップロード
export async function POST(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id: templateId } = await params
    
    // テンプレートの存在確認
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      return NextResponse.json(
        { success: false, error: 'テンプレートが見つかりません' },
        { status: 404 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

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
    await prisma.templateAttachment.create({
      data: {
        templateId,
        attachmentId: attachment.id,
      },
    })

    return NextResponse.json({ success: true, data: attachment }, { status: 201 })
  } catch (error) {
    console.error('Failed to upload attachment:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルのアップロードに失敗しました' },
      { status: 500 }
    )
  }
}

// テンプレートから添付ファイルを削除（関連のみ削除 or ファイルごと削除）
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id: templateId } = await params
    const { searchParams } = new URL(request.url)
    const attachmentId = searchParams.get('attachmentId')
    const deleteFile = searchParams.get('deleteFile') === 'true'

    if (!attachmentId) {
      return NextResponse.json(
        { success: false, error: 'attachmentIdが指定されていません' },
        { status: 400 }
      )
    }

    // 関連の存在確認
    const templateAttachment = await prisma.templateAttachment.findUnique({
      where: {
        templateId_attachmentId: {
          templateId,
          attachmentId,
        },
      },
      include: {
        attachment: true,
      },
    })

    if (!templateAttachment) {
      return NextResponse.json(
        { success: false, error: 'テンプレートと添付ファイルの関連が見つかりません' },
        { status: 404 }
      )
    }

    // 関連を削除
    await prisma.templateAttachment.delete({
      where: {
        templateId_attachmentId: {
          templateId,
          attachmentId,
        },
      },
    })

    // ファイルごと削除する場合
    if (deleteFile) {
      // 他のテンプレートとの関連がないかチェック
      const otherRelations = await prisma.templateAttachment.count({
        where: { attachmentId },
      })

      if (otherRelations === 0) {
        // ファイル削除
        const filePath = getSafeFilePath(templateAttachment.attachment.storedName)
        if (existsSync(filePath)) {
          await unlink(filePath)
        }

        // DB削除
        await prisma.attachment.delete({
          where: { id: attachmentId },
        })
      }
    }

    return NextResponse.json({ success: true, data: { templateId, attachmentId } })
  } catch (error) {
    console.error('Failed to delete template attachment:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルの削除に失敗しました' },
      { status: 500 }
    )
  }
}
