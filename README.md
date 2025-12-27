# 定例タスク管理アプリ

毎月・四半期・半期・年次などの定例タスクの漏れ防止と、マニュアル添付による実施ミス防止を目的としたタスク管理Webアプリです。

## 🌐 デプロイ方法（Vercel推奨）

### 1. GitHubリポジトリの作成

```bash
# GitHubで新しいリポジトリを作成し、プッシュ
git remote add origin https://github.com/YOUR_USERNAME/task-manager.git
git push -u origin main
```

### 2. Vercelでプロジェクト作成

1. [Vercel](https://vercel.com) にログイン
2. 「New Project」→ GitHubリポジトリを選択
3. 「Deploy」をクリック

### 3. Vercel Postgres の設定

1. Vercel Dashboard → 「Storage」タブ
2. 「Create Database」→「Postgres」を選択
3. データベース名を入力して作成
4. プロジェクトと接続（Connect to Project）
5. 環境変数が自動設定される

### 4. Vercel Blob の設定

1. Vercel Dashboard → 「Storage」タブ
2. 「Create Database」→「Blob」を選択
3. プロジェクトと接続
4. `BLOB_READ_WRITE_TOKEN` が自動設定される

### 5. データベースマイグレーション

```bash
# Vercel CLIをインストール
npm i -g vercel

# 環境変数を取得
vercel env pull .env.local

# マイグレーション実行
npx prisma migrate deploy
```

### 6. 再デプロイ

Vercel Dashboard で「Redeploy」をクリック

---

## 主な機能

### テンプレート機能
- 定期タスクのテンプレートを作成・管理
- 繰り返し間隔: 1ヶ月/3ヶ月/6ヶ月/9ヶ月/12ヶ月に対応
- 期限日ルール: 毎月X日 または 第N営業日（土日除外）
- 起点月（startYearMonth）を指定し、そこから繰り返し
- マニュアル（PDF、画像、テキスト、Office文書）の添付

### タスク管理
- テンプレートから対象月のタスクを自動生成
- タスクのステータス管理（未着手/進行中/完了/スキップ）
- 重複防止（同一テンプレート×同一対象月は1件のみ）

### ダッシュボード
- 期限超過・本日期限・期限間近のタスクを強調表示
- 月別のタスク一覧
- ワンクリックでタスク生成

### 添付ファイルプレビュー
- PDF: アプリ内埋め込み表示
- 画像（PNG/JPG/WebP/GIF）: アプリ内表示
- テキスト（TXT/MD）: アプリ内表示
- Office文書（DOC/DOCX/XLS/XLSX）: プレビュー不可、ダウンロードにフォールバック

## 技術スタック

- **フレームワーク**: Next.js 16 (App Router) + TypeScript
- **スタイリング**: Tailwind CSS
- **データベース**: Vercel Postgres (本番) / SQLite (ローカル)
- **ファイルストレージ**: Vercel Blob
- **テスト**: Jest

## ローカル開発

### セットアップ

```bash
# 依存関係インストール
npm install

# SQLite用スキーマに切り替え（ローカル開発時）
cp prisma/schema.sqlite.prisma prisma/schema.prisma

# DBマイグレーション
npx prisma migrate dev

# 開発サーバー起動
npm run dev
```

ブラウザで http://localhost:3000 を開きます。

### 注意事項

ローカル開発でファイルアップロードを使用する場合は、`BLOB_READ_WRITE_TOKEN` が必要です。
Vercel Blobのトークンを取得するか、ローカル用にファイルシステムを使用する実装に切り替えてください。

## 使い方

### 1. テンプレートの作成

1. ナビゲーションから「テンプレート」をクリック
2. 「+ 新規作成」ボタンをクリック
3. 必要事項を入力:
   - **タイトル**: タスク名（例：月次売上報告書作成）
   - **期限ルール**: 「毎月指定日」または「第N営業日」
   - **繰り返し間隔**: 毎月/四半期/半期/年次など
   - **起点月**: タスクを開始する月（YYYY-MM）
4. 「作成」をクリック

### 2. マニュアルの添付（テンプレート編集画面）

1. テンプレート一覧から対象の「編集」をクリック
2. 「添付マニュアル」セクションでファイルをアップロード
3. PDF、画像、テキスト、Office文書に対応（最大20MB）

### 3. タスクの生成

1. ダッシュボードで対象月を選択
2. 「タスク生成」ボタンをクリック
3. 対象月に該当するテンプレートからタスクが自動生成されます

### 4. タスクの完了

1. ダッシュボードまたはタスク一覧からタスクをクリック
2. タスク詳細画面でステータスを変更
3. 「完了にする」ボタンで即完了も可能

### 5. マニュアルの参照

1. タスク詳細画面の「添付マニュアル」セクションを確認
2. 「プレビュー」でアプリ内表示（対応形式のみ）
3. 「ダウンロード」でファイルを保存

## 繰り返しロジックの詳細

タスク生成時、各テンプレートについて以下の判定を行います：

```
diffMonths = monthsBetween(startYearMonth, targetYearMonth)
対象 = diffMonths >= 0 && diffMonths % intervalMonths === 0
```

例：
- 起点月 2025-01、間隔 3ヶ月の場合
  - 2025-01 → 対象（diffMonths=0）
  - 2025-02 → 対象外（diffMonths=1、1%3≠0）
  - 2025-04 → 対象（diffMonths=3、3%3=0）
  - 2024-12 → 対象外（diffMonths=-1、負の値）

## 営業日計算仕様

- **営業日**: 月〜金（土日のみ除外、祝日は営業日としてカウント）
- **第N営業日**: 月内の営業日を1からカウントし、N番目の日付を返す
- **月内営業日数超過時**: 最終営業日を返す
- **期限間近判定**: 期限日から3営業日前以内

## コマンド一覧

```bash
# 開発サーバー起動
npm run dev

# 本番ビルド
npm run build

# 本番サーバー起動
npm start

# テスト実行
npm test

# DBマイグレーション
npm run db:migrate

# Prisma Studio（DBブラウザ）
npm run db:studio
```

## プロジェクト構造

```
webapp/
├── prisma/
│   ├── schema.prisma        # PostgreSQL用スキーマ（本番）
│   └── schema.sqlite.prisma # SQLite用スキーマ（ローカル）
├── src/
│   ├── app/
│   │   ├── api/             # REST API
│   │   ├── templates/       # テンプレート画面
│   │   ├── tasks/           # タスク画面
│   │   └── page.tsx         # ダッシュボード
│   ├── components/          # 共通コンポーネント
│   ├── lib/                 # ユーティリティ
│   └── __tests__/           # テスト
├── .env.example             # 環境変数サンプル
└── package.json
```

## 環境変数

| 変数名 | 説明 | 必須 |
|--------|------|------|
| `DATABASE_URL` | PostgreSQL接続URL | ✅ |
| `DIRECT_URL` | PostgreSQL直接接続URL | ✅ |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blobトークン | ✅（ファイルアップロード時） |

## 動作確認チェックリスト

### テンプレート機能
- [ ] テンプレートの新規作成
- [ ] 毎月指定日ルールでの作成
- [ ] 第N営業日ルールでの作成
- [ ] 繰り返し間隔（1/3/6/9/12ヶ月）の設定
- [ ] 起点月の設定
- [ ] テンプレートの編集
- [ ] テンプレートの削除
- [ ] テンプレートの有効/無効切り替え

### 添付ファイル機能
- [ ] ファイルのアップロード（PDF）
- [ ] ファイルのアップロード（画像）
- [ ] PDFのプレビュー
- [ ] 画像のプレビュー
- [ ] ファイルのダウンロード
- [ ] ファイルの削除

### タスク機能
- [ ] 当月タスクの生成
- [ ] 指定月タスクの生成
- [ ] 重複タスクの生成防止
- [ ] ステータス変更

### ダッシュボード
- [ ] 期限超過タスクの強調表示
- [ ] 本日期限タスクの強調表示
- [ ] 月選択の切り替え

## ライセンス

MIT
