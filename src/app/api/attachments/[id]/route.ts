import { NextRequest, NextResponse } from 'next/server'
import { del } from '@vercel/blob'
import { prisma } from '@/lib/prisma'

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

    // ファイル内容を返す場合（Vercel Blobからプロキシ）
    if (action === 'download' || action === 'preview') {
      try {
        const response = await fetch(attachment.blobUrl)
        if (!response.ok) {
          return NextResponse.json(
            { success: false, error: 'ファイルの取得に失敗しました' },
            { status: 404 }
          )
        }

        const blob = await response.blob()

        const headers: Record<string, string> = {
          'Content-Type': attachment.mimeType,
          'Content-Length': attachment.size.toString(),
        }

        if (action === 'download') {
          headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`
        } else {
          headers['Content-Disposition'] = `inline; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`
        }

        return new NextResponse(blob, { headers })
      } catch (fetchError) {
        console.error('Failed to fetch blob:', fetchError)
        return NextResponse.json(
          { success: false, error: 'ファイルの取得に失敗しました' },
          { status: 500 }
        )
      }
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

    // Vercel Blobから削除
    try {
      await del(attachment.blobUrl)
    } catch (delError) {
      console.error('Failed to delete blob:', delError)
      // Blob削除に失敗してもDBからは削除する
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
