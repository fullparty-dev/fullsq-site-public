import { NextRequest, NextResponse } from 'next/server';

import { generateDisplayIdSuggestions } from '@/lib/validation/displayId';

/**
 * displayIDの提案を生成するAPI
 * GET /api/user/displayid/suggestions?name=example
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const baseName = searchParams.get('name');

    if (!baseName) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'ベース名が指定されていません',
          suggestions: []
        },
        { status: 400 }
      );
    }

    // 提案を生成
    const suggestions = generateDisplayIdSuggestions(baseName);

    return NextResponse.json({
      success: true,
      suggestions: suggestions
    });

  } catch (_error) {
    const body: { success: false; message: string; suggestions: never[]; error?: string } = {
      success: false,
      message: 'サーバーエラーが発生しました',
      suggestions: [],
    };
    if (process.env.NODE_ENV === 'development') {
      body.error = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}