import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { GenerateTasksRequest, RuleType } from '@/types'
import {
  isTemplateActiveForMonth,
  getNthBusinessDay,
  getMonthlyDate,
} from '@/lib/business-days'

// タスク生成
export async function POST(request: NextRequest) {
  try {
    const body: GenerateTasksRequest = await request.json()

    // バリデーション
    if (!body.targetYearMonth || !/^\d{4}-\d{2}$/.test(body.targetYearMonth)) {
      return NextResponse.json(
        { success: false, error: '対象月はYYYY-MM形式で指定してください' },
        { status: 400 }
      )
    }

    const [targetYear, targetMonth] = body.targetYearMonth.split('-').map(Number)

    // 有効なテンプレートを取得
    const templates = await prisma.template.findMany({
      where: { active: true },
    })

    const createdTasks = []
    const skippedTemplates = []
    const errors = []

    for (const template of templates) {
      try {
        // このテンプレートが対象月に該当するか判定
        if (!isTemplateActiveForMonth(
          template.startYearMonth,
          template.intervalMonths,
          body.targetYearMonth
        )) {
          skippedTemplates.push({
            templateId: template.id,
            title: template.title,
            reason: '繰り返し間隔に該当しない月',
          })
          continue
        }

        // 既存タスクの重複チェック
        const existingTask = await prisma.task.findUnique({
          where: {
            templateId_targetYearMonth: {
              templateId: template.id,
              targetYearMonth: body.targetYearMonth,
            },
          },
        })

        if (existingTask) {
          skippedTemplates.push({
            templateId: template.id,
            title: template.title,
            reason: '既にタスクが存在',
          })
          continue
        }

        // 期限日を計算
        let dueDate: Date

        if (template.ruleType === RuleType.MONTHLY_DATE && template.dayOfMonth) {
          dueDate = getMonthlyDate(targetYear, targetMonth, template.dayOfMonth)
        } else if (template.ruleType === RuleType.MONTHLY_BIZDAY && template.bizDayNth) {
          dueDate = getNthBusinessDay(targetYear, targetMonth, template.bizDayNth)
        } else {
          errors.push({
            templateId: template.id,
            title: template.title,
            error: '期限日ルールが不正です',
          })
          continue
        }

        // タスク作成
        const task = await prisma.task.create({
          data: {
            templateId: template.id,
            title: template.title,
            description: template.description,
            targetYearMonth: body.targetYearMonth,
            dueDate,
            status: 'NOT_STARTED',
          },
        })

        createdTasks.push(task)
      } catch (err) {
        console.error(`Failed to create task for template ${template.id}:`, err)
        errors.push({
          templateId: template.id,
          title: template.title,
          error: err instanceof Error ? err.message : '不明なエラー',
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        targetYearMonth: body.targetYearMonth,
        created: createdTasks.length,
        skipped: skippedTemplates.length,
        errors: errors.length,
        createdTasks,
        skippedTemplates,
        errorDetails: errors,
      },
    })
  } catch (error) {
    console.error('Failed to generate tasks:', error)
    return NextResponse.json(
      { success: false, error: 'タスクの生成に失敗しました' },
      { status: 500 }
    )
  }
}
