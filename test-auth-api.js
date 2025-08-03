const { request } = require('undici')

const BASE_URL = 'http://localhost:3000/api'

// テスト用のユーザーデータ（実際のメールアドレスを使用）
const testUser = {
  email: 'tasuku.wt@gmail.com', // 実際のメールアドレスに変更してください
  password: 'testpassword123',
  name: 'Test User',
  confirmPassword: 'testpassword123'
}

async function makeRequest(url, options = {}) {
  const { body, ...rest } = options
  const response = await request(url, {
    ...rest,
    body: body ? JSON.stringify(body) : undefined,
  })
  
  const data = await response.body.json()
  return { statusCode: response.statusCode, data }
}

async function testSignup() {
  console.log('=== サインアップテスト ===')
  
  try {
    const { statusCode, data } = await makeRequest(`${BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: testUser,
    })
    
    if (statusCode === 200) {
      console.log('✅ サインアップ成功:', data)
      return data
    } else {
      console.log('❌ サインアップ失敗:', data)
      return null
    }
  } catch (error) {
    console.error('❌ サインアップエラー:', error.message)
    return null
  }
}

async function testLogin() {
  console.log('\n=== ログインテスト ===')
  
  try {
    const { statusCode, data } = await makeRequest(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: {
        email: testUser.email,
        password: testUser.password,
      },
    })
    
    if (statusCode === 200) {
      console.log('✅ ログイン成功:', data)
      return data.session?.access_token
    } else {
      console.log('❌ ログイン失敗:', data)
      return null
    }
  } catch (error) {
    console.error('❌ ログインエラー:', error.message)
    return null
  }
}

async function testGetProfile(token) {
  console.log('\n=== プロフィール取得テスト ===')
  
  try {
    const { statusCode, data } = await makeRequest(`${BASE_URL}/user/profile`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
    
    if (statusCode === 200) {
      console.log('✅ プロフィール取得成功:', data)
      return data
    } else {
      console.log('❌ プロフィール取得失敗:', data)
      return null
    }
  } catch (error) {
    console.error('❌ プロフィール取得エラー:', error.message)
    return null
  }
}

async function testUpdateProfile(token) {
  console.log('\n=== プロフィール更新テスト ===')
  
  try {
    const { statusCode, data } = await makeRequest(`${BASE_URL}/user/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: {
        name: 'Updated Test User',
        bio: 'This is an updated bio for testing',
        devices: ['PC', 'PS5'],
      },
    })
    
    if (statusCode === 200) {
      console.log('✅ プロフィール更新成功:', data)
      return data
    } else {
      console.log('❌ プロフィール更新失敗:', data)
      return null
    }
  } catch (error) {
    console.error('❌ プロフィール更新エラー:', error.message)
    return null
  }
}

async function runTests() {
  console.log('🚀 認証APIテストを開始...\n')
  
  // 1. サインアップテスト
  const signupResult = await testSignup()
  
  if (signupResult) {
    // 2. ログインテスト
    const token = await testLogin()
    
    if (token) {
      // 3. プロフィール取得テスト
      await testGetProfile(token)
      
      // 4. プロフィール更新テスト
      await testUpdateProfile(token)
    }
  }
  
  console.log('\n🎉 テスト完了！')
}

// テスト実行
runTests().catch(console.error) 