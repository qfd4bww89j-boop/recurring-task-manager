import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TaskStatus, TaskUpdateRequest } from '@/types'

type Params = Promise<{ id: string }>

// タスク取得
export async function GET(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        template: {
          include: {
            attachments: {
              include: {
                attachment: true,
              },
            },
          },
        },
      },
    })

    if (!task) {
      return NextResponse.json(
        { success: false, error: 'タスクが見つかりません' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: task })
  } catch (error) {
    console.error('Failed to fetch task:', error)
    return NextResponse.json(
      { success: false, error: 'タスクの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// タスク更新（主にステータス変更）
export async function PUT(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    const body: TaskUpdateRequest = await request.json()

    // タスクの存在確認
    const existing = await prisma.task.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'タスクが見つかりません' },
        { status: 404 }
      )
    }

    // ステータスのバリデーション
    if (body.status && !Object.values(TaskStatus).includes(body.status)) {
      return NextResponse.json(
        { success: false, error: '無効なステータスです' },
        { status: 400 }
      )
    }

    // completedAtの自動設定
    let completedAt: Date | null | undefined = undefined
    if (body.status === TaskStatus.COMPLETED) {
      completedAt = new Date()
    } else if (body.status) {
      completedAt = null
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        status: body.status,
        completedAt,
      },
      include: {
        template: {
          include: {
            attachments: {
              include: {
                attachment: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json({ success: true, data: task })
  } catch (error) {
    console.error('Failed to update task:', error)
    return NextResponse.json(
      { success: false, error: 'タスクの更新に失敗しました' },
      { status: 500 }
    )
  }
}

// タスク削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    
    // タスクの存在確認
    const existing = await prisma.task.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'タスクが見つかりません' },
        { status: 404 }
      )
    }

    await prisma.task.delete({ where: { id } })

    return NextResponse.json({ success: true, data: { id } })
  } catch (error) {
    console.error('Failed to delete task:', error)
    return NextResponse.json(
      { success: false, error: 'タスクの削除に失敗しました' },
      { status: 500 }
    )
  }
}
