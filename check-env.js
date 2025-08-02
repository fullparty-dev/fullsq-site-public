require('dotenv').config({ path: '.env.local' })

console.log('=== 環境変数チェック ===')
console.log('DATABASE_URL:', process.env.DATABASE_URL ? '設定済み' : '未設定')
console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '設定済み' : '未設定')
console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '設定済み' : '未設定')

if (process.env.DATABASE_URL) {
  console.log('\n=== DATABASE_URL の詳細 ===')
  const url = process.env.DATABASE_URL
  console.log('URL:', url)
  
  if (url.includes('localhost')) {
    console.log('⚠️  警告: localhostが含まれています。SupabaseのURLに変更してください。')
  } else if (url.includes('supabase.co')) {
    console.log('✅ SupabaseのURLが正しく設定されています。')
  }
} 