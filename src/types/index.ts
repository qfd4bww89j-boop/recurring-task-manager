// タスクステータス
export const TaskStatus = {
  NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  SKIPPED: 'SKIPPED',
} as const

export type TaskStatusType = typeof TaskStatus[keyof typeof TaskStatus]

// 期限日ルールタイプ
export const RuleType = {
  MONTHLY_DATE: 'MONTHLY_DATE',     // 毎月X日
  MONTHLY_BIZDAY: 'MONTHLY_BIZDAY', // 第N営業日
} as const

export type RuleTypeType = typeof RuleType[keyof typeof RuleType]

// 繰り返し間隔（月数）
export const IntervalMonths = [1, 3, 6, 9, 12] as const
export type IntervalMonthsType = typeof IntervalMonths[number]

// タスクステータスの日本語ラベル
export const TaskStatusLabel: Record<TaskStatusType, string> = {
  NOT_STARTED: '未着手',
  IN_PROGRESS: '進行中',
  COMPLETED: '完了',
  SKIPPED: 'スキップ',
}

// ルールタイプの日本語ラベル
export const RuleTypeLabel: Record<RuleTypeType, string> = {
  MONTHLY_DATE: '毎月指定日',
  MONTHLY_BIZDAY: '第N営業日',
}

// 繰り返し間隔の日本語ラベル
export const IntervalMonthsLabel: Record<IntervalMonthsType, string> = {
  1: '毎月',
  3: '3ヶ月ごと（四半期）',
  6: '6ヶ月ごと（半期）',
  9: '9ヶ月ごと',
  12: '12ヶ月ごと（年次）',
}

// 期限ステータス
export type DueDateStatus = 'overdue' | 'today' | 'upcoming' | 'normal'

// APIレスポンス型
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// テンプレート作成/更新リクエスト
export interface TemplateRequest {
  title: string
  description?: string
  active?: boolean
  ruleType: RuleTypeType
  dayOfMonth?: number
  bizDayNth?: number
  intervalMonths: IntervalMonthsType
  startYearMonth: string
}

// タスク更新リクエスト
export interface TaskUpdateRequest {
  status?: TaskStatusType
}

// タスク生成リクエスト
export interface GenerateTasksRequest {
  targetYearMonth: string
}

// プレビュー対応ファイル形式
export const PreviewableMimeTypes = {
  // PDF - アプリ内埋め込み表示
  'application/pdf': true,
  // 画像 - アプリ内表示
  'image/png': true,
  'image/jpeg': true,
  'image/webp': true,
  'image/gif': true,
  // テキスト - アプリ内表示
  'text/plain': true,
  'text/markdown': true,
} as const

export function isPreviewable(mimeType: string): boolean {
  return mimeType in PreviewableMimeTypes
}

// プレビュー不可（ダウンロードにフォールバック）
export const NonPreviewableMimeTypes = [
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const
