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

    console.log(`💡 displayID提案生成: ${baseName}`);

    // displayIDの提案を生成
    const suggestions = generateDisplayIdSuggestions(baseName);

    console.log(`✅ ${suggestions.length}個の提案を生成しました:`, suggestions);

    return NextResponse.json({
      success: true,
      baseName: baseName,
      suggestions: suggestions,
      message: `${suggestions.length}個の提案を生成しました`
    });

  } catch (error) {
    console.error('❌ displayID提案生成エラー:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'サーバーエラーが発生しました',
        suggestions: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}