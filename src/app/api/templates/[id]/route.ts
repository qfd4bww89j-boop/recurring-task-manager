import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TemplateRequest, IntervalMonths, RuleType } from '@/types'

type Params = Promise<{ id: string }>

// テンプレート取得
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

    return NextResponse.json({ success: true, data: template })
  } catch (error) {
    console.error('Failed to fetch template:', error)
    return NextResponse.json(
      { success: false, error: 'テンプレートの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// テンプレート更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    const body: TemplateRequest = await request.json()

    // テンプレートの存在確認
    const existing = await prisma.template.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'テンプレートが見つかりません' },
        { status: 404 }
      )
    }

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

    const template = await prisma.template.update({
      where: { id },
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

    return NextResponse.json({ success: true, data: template })
  } catch (error) {
    console.error('Failed to update template:', error)
    return NextResponse.json(
      { success: false, error: 'テンプレートの更新に失敗しました' },
      { status: 500 }
    )
  }
}

// テンプレート削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { id } = await params
    
    // テンプレートの存在確認
    const existing = await prisma.template.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'テンプレートが見つかりません' },
        { status: 404 }
      )
    }

    await prisma.template.delete({ where: { id } })

    return NextResponse.json({ success: true, data: { id } })
  } catch (error) {
    console.error('Failed to delete template:', error)
    return NextResponse.json(
      { success: false, error: 'テンプレートの削除に失敗しました' },
      { status: 500 }
    )
  }
}
