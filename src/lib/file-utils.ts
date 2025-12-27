import path from 'path'

// 最大ファイルサイズ（20MB）
export const MAX_FILE_SIZE = 20 * 1024 * 1024

// 許可されるMIMEタイプ
export const ALLOWED_MIME_TYPES = [
  // PDF
  'application/pdf',
  // 画像
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  // テキスト
  'text/plain',
  'text/markdown',
  // Office文書（プレビュー不可だがアップロードは許可）
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const

// 許可される拡張子
export const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.txt',
  '.md',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
] as const

/**
 * ファイル名のサニタイズ（パストラバーサル対策）
 */
export function sanitizeFileName(fileName: string): string {
  // パス区切り文字を除去
  return fileName
    .replace(/[/\\]/g, '')
    .replace(/\.\./g, '')
    .trim()
}

/**
 * 拡張子の検証
 */
export function isAllowedExtension(fileName: string): boolean {
  const ext = path.extname(fileName).toLowerCase()
  return ALLOWED_EXTENSIONS.includes(ext as typeof ALLOWED_EXTENSIONS[number])
}

/**
 * MIMEタイプの検証
 */
export function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.includes(mimeType as typeof ALLOWED_MIME_TYPES[number])
}

/**
 * ファイルサイズの検証
 */
export function isAllowedFileSize(size: number): boolean {
  return size > 0 && size <= MAX_FILE_SIZE
}

/**
 * ファイルの完全な検証
 */
export function validateFile(
  fileName: string,
  mimeType: string,
  size: number
): { valid: boolean; error?: string } {
  if (!isAllowedExtension(fileName)) {
    return {
      valid: false,
      error: `許可されていない拡張子です。許可される拡張子: ${ALLOWED_EXTENSIONS.join(', ')}`,
    }
  }

  if (!isAllowedMimeType(mimeType)) {
    return {
      valid: false,
      error: '許可されていないファイル形式です',
    }
  }

  if (!isAllowedFileSize(size)) {
    return {
      valid: false,
      error: `ファイルサイズは${MAX_FILE_SIZE / 1024 / 1024}MB以下にしてください`,
    }
  }

  return { valid: true }
}
