import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { signupSchema } from '@/lib/validations/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // バリデーション
    const validatedData = signupSchema.parse(body)
    
    // Supabaseでサインアップ
    const { data, error } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
    })
    
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    
    // ユーザーが作成された場合、Prismaでもユーザーレコードを作成
    if (data.user) {
      await prisma.user.create({
        data: {
          id: data.user.id,
          email: data.user.email!,
        },
      })
    }
    
    return NextResponse.json({
      user: data.user,
      session: data.session,
    })
    
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 