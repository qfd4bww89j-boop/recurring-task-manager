import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TaskStatus } from '@/types'

// タスク一覧取得
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const yearMonth = searchParams.get('yearMonth')
    const status = searchParams.get('status')
    const templateId = searchParams.get('templateId')

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {}

    if (yearMonth) {
      where.targetYearMonth = yearMonth
    }

    if (status && Object.values(TaskStatus).includes(status as typeof TaskStatus[keyof typeof TaskStatus])) {
      where.status = status
    }

    if (templateId) {
      where.templateId = templateId
    }

    const tasks = await prisma.task.findMany({
      where,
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
      orderBy: { dueDate: 'asc' },
    })

    return NextResponse.json({ success: true, data: tasks })
  } catch (error) {
    console.error('Failed to fetch tasks:', error)
    return NextResponse.json(
      { success: false, error: 'タスクの取得に失敗しました' },
      { status: 500 }
    )
  }
}
