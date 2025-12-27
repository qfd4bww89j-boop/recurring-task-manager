import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TemplateRequest, IntervalMonths, RuleType } from '@/types'

// テンプレート一覧取得
export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      include: {
        attachments: {
          include: {
            attachment: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ success: true, data: templates })
  } catch (error) {
    console.error('Failed to fetch templates:', error)
    return NextResponse.json(
      { success: false, error: 'テンプレートの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// テンプレート作成
export async function POST(request: NextRequest) {
  try {
    const body: TemplateRequest = await request.json()

    // バリデーション
    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { success: false, error: 'タイトルは必須です' },
        { status: 400 }
      )
    }

    if (!body.ruleType || !Object.values(RuleType).includes(body.ruleType)) {
      return NextResponse.json(
        { success: false, error: '有効な期限ルールタイプを指定してください' },
        { status: 400 }
      )
    }

    if (body.ruleType === RuleType.MONTHLY_DATE) {
      if (!body.dayOfMonth || body.dayOfMonth < 1 || body.dayOfMonth > 31) {
        return NextResponse.json(
          { success: false, error: '毎月の日付は1〜31の範囲で指定してください' },
          { status: 400 }
        )
      }
    }

    if (body.ruleType === RuleType.MONTHLY_BIZDAY) {
      if (!body.bizDayNth || body.bizDayNth < 1 || body.bizDayNth > 23) {
        return NextResponse.json(
          { success: false, error: '第N営業日は1〜23の範囲で指定してください' },
          { status: 400 }
        )
      }
    }

    if (!body.intervalMonths || !IntervalMonths.includes(body.intervalMonths)) {
      return NextResponse.json(
        { success: false, error: '繰り返し間隔は1, 3, 6, 9, 12のいずれかを指定してください' },
        { status: 400 }
      )
    }

    if (!body.startYearMonth || !/^\d{4}-\d{2}$/.test(body.startYearMonth)) {
      return NextResponse.json(
        { success: false, error: '起点月はYYYY-MM形式で指定してください' },
        { status: 400 }
      )
    }

    const template = await prisma.template.create({
      data: {
        title: body.title.trim(),
        description: body.description?.trim() || null,
        active: body.active ?? true,
        ruleType: body.ruleType,
        dayOfMonth: body.ruleType === RuleType.MONTHLY_DATE ? body.dayOfMonth : null,
        bizDayNth: body.ruleType === RuleType.MONTHLY_BIZDAY ? body.bizDayNth : null,
        intervalMonths: body.intervalMonths,
        startYearMonth: body.startYearMonth,
      },
    })

    return NextResponse.json({ success: true, data: template }, { status: 201 })
  } catch (error) {
    console.error('Failed to create template:', error)
    return NextResponse.json(
      { success: false, error: 'テンプレートの作成に失敗しました' },
      { status: 500 }
    )
  }
}
