require('dotenv').config({ path: '.env.local' })

console.log('🔑 Service Role Key の確認')
console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '設定済み' : '未設定')
console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '設定済み' : '未設定')
console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '設定済み' : '未設定')

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.log('\n❌ SUPABASE_SERVICE_ROLE_KEY が設定されていません')
  console.log('Supabase Dashboard > Settings > API > service_role key をコピーして .env.local に追加してください')
} else {
  console.log('\n✅ SUPABASE_SERVICE_ROLE_KEY が設定されています')
}
