import { NextRequest, NextResponse } from 'next/server'
import { put, del } from '@vercel/blob'
import { prisma } from '@/lib/prisma'
import {
  MAX_FILE_SIZE,
  sanitizeFileName,
  isAllowedExtension,
  isAllowedMimeType,
  isAllowedFileSize,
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

// テンプレートに添付ファイルをアップロード（Vercel Blob）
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
        // Vercel Blobから削除
        try {
          await del(templateAttachment.attachment.blobUrl)
        } catch (delError) {
          console.error('Failed to delete blob:', delError)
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
