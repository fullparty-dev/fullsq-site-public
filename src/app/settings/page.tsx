import { redirect } from 'next/navigation'

export default function SettingsPage() {
  // 設定ページにアクセスされた場合はアカウント管理ページにリダイレクト
  redirect('/account')
}