const { PrismaClient } = require('@prisma/client')

async function testConnection() {
  const prisma = new PrismaClient()
  
  try {
    console.log('データベース接続をテスト中...')
    
    // 簡単なクエリを実行
    const result = await prisma.$queryRaw`SELECT 1 as test`
    console.log('✅ 接続成功！', result)
    
  } catch (error) {
    console.error('❌ 接続エラー:', error.message)
    
    if (error.message.includes('password')) {
      console.log('💡 パスワードが間違っている可能性があります')
    } else if (error.message.includes('ENOTFOUND')) {
      console.log('💡 ホスト名が間違っている可能性があります')
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('💡 ポート番号が間違っている可能性があります')
    }
  } finally {
    await prisma.$disconnect()
  }
}

testConnection() 