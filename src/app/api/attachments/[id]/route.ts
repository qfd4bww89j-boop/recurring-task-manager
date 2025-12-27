import { NextRequest, NextResponse } from 'next/server'
import { readFile, unlink } from 'fs/promises'
import { existsSync } from 'fs'
import { prisma } from '@/lib/prisma'
import { getSafeFilePath } from '@/lib/file-utils'

type Params = Promise<{ id: string }>

// 添付ファイル情報取得
export async function GET(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') // 'download' または 'preview'

    const attachment = await prisma.attachment.findUnique({
      where: { id },
    })

    if (!attachment) {
      return NextResponse.json(
        { success: false, error: '添付ファイルが見つかりません' },
        { status: 404 }
      )
    }

    // ファイル内容を返す場合
    if (action === 'download' || action === 'preview') {
      const filePath = getSafeFilePath(attachment.storedName)

      if (!existsSync(filePath)) {
        return NextResponse.json(
          { success: false, error: 'ファイルが見つかりません' },
          { status: 404 }
        )
      }

      const fileBuffer = await readFile(filePath)

      const headers: Record<string, string> = {
        'Content-Type': attachment.mimeType,
        'Content-Length': attachment.size.toString(),
      }

      if (action === 'download') {
        // ダウンロード用：attachment として返す
        headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`
      } else {
        // プレビュー用：inline として返す
        headers['Content-Disposition'] = `inline; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`
      }

      return new NextResponse(fileBuffer, { headers })
    }

    // ファイル情報のみを返す
    return NextResponse.json({ success: true, data: attachment })
  } catch (error) {
    console.error('Failed to fetch attachment:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 添付ファイル削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params

    const attachment = await prisma.attachment.findUnique({
      where: { id },
    })

    if (!attachment) {
      return NextResponse.json(
        { success: false, error: '添付ファイルが見つかりません' },
        { status: 404 }
      )
    }

    // ファイルを削除
    const filePath = getSafeFilePath(attachment.storedName)
    if (existsSync(filePath)) {
      await unlink(filePath)
    }

    // DBから削除（関連するTemplateAttachmentも自動削除される）
    await prisma.attachment.delete({
      where: { id },
    })

    return NextResponse.json({ success: true, data: { id } })
  } catch (error) {
    console.error('Failed to delete attachment:', error)
    return NextResponse.json(
      { success: false, error: '添付ファイルの削除に失敗しました' },
      { status: 500 }
    )
  }
}
