// 認証サービスモジュール
// - Zod スキーマによる実行時データ検証
// - バックエンド POST /api/auth/login を呼び出す loginApi 関数を提供
import http from '@/services/http'
import { LoginResponseSchema } from '@/schemas/auth'
import type { LoginRequest, LoginResponse } from '@/schemas/auth'

// ログイン API を呼び出し、LoginResponse を返す
// レスポンスデータを Zod スキーマで実行時検証する（厳格モード）
export async function loginApi(req: LoginRequest): Promise<LoginResponse> {
  const res = await http.post('/auth/login', req)
  // 検証失敗時は ZodError をスロー → http.ts のインターセプターがキャッチしてトースト表示
  return LoginResponseSchema.parse(res.data.data)
}
