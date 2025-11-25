import { NextRequest, NextResponse } from 'next/server'

import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler'
import { parseAndValidate } from '@/lib/api-helpers'
import { prisma } from '@/lib/prisma'
import { notifyPartyMembersOfProfileUpdate } from '@/lib/realtime'
import { gameProfileSchema } from '@/lib/validation/auth'


async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // UserGameProfileを取得または作成
    let gameProfile = await prisma.userGameProfile.findUnique({
      where: { userId: user.id },
      include: {
        gameIds: true,
        vcIds: true
      }
    });

    if (!gameProfile) {
      // UserGameProfileが存在しない場合は作成
      gameProfile = await prisma.userGameProfile.create({
        data: {
          userId: user.id,
          isDiscordLinked: false,
          lastMatchedUserIds: [],
          hostedPartyCount: 0,
          joinedPartyCount: 0,
          reputationScore: 0,
          joinedPartyIds: []
        },
        include: {
          gameIds: true,
          vcIds: true
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: gameProfile
    });
    
  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'fetch_game_profile'
    });
  }
}

async function handlePUT(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // リクエストボディのパースとバリデーション
    const { data: validatedData, error: validationError } = await parseAndValidate(
      request,
      gameProfileSchema,
      'game profile update'
    );

    if (validationError) {
      return validationError;
    }

    if (!validatedData) {
      return NextResponse.json(
        { error: 'Validation failed' },
        { status: 400 }
      );
    }

    // 構造化データを処理
    const { ingameId, vcId, ...otherData } = validatedData;
    
    // トランザクションで構造化データを更新
    const updatedProfile = await prisma.$transaction(async (tx) => {
      // UserGameProfileが存在するか確認し、なければ作成
      let existingProfile = await tx.userGameProfile.findUnique({
        where: { userId: user.id }
      });

      if (!existingProfile) {
        existingProfile = await tx.userGameProfile.create({
          data: {
            userId: user.id,
            isDiscordLinked: false,
            lastMatchedUserIds: [],
            hostedPartyCount: 0,
            joinedPartyCount: 0,
            reputationScore: 0,
            joinedPartyIds: []
          }
        });
      }

      // 既存のゲームIDとVC IDを削除
      await tx.userGameId.deleteMany({
        where: { userId: user.id }
      });
      await tx.userVcId.deleteMany({
        where: { userId: user.id }
      });
      
      // 新しいゲームIDを挿入（gameIdはマスターデータの形式で保存）
      if (ingameId && Object.keys(ingameId).length > 0) {
        await tx.userGameId.createMany({
          data: Object.entries(ingameId).map(([gameId, value]) => ({
            userId: user.id,
            gameId, // マスターデータの形式（Apex, VALO, OW2）で保存
            value: value.trim()
          }))
        });
      }
      
      // 新しいVC IDを挿入
      if (vcId && Object.keys(vcId).length > 0) {
        await tx.userVcId.createMany({
          data: Object.entries(vcId).map(([vcToolId, value]) => ({
            userId: user.id,
            vcToolId,
            value: value.trim()
          }))
        });
      }
      
      // その他のフィールドを更新
      return await tx.userGameProfile.update({
        where: { userId: user.id },
        data: otherData
      });
    });

    // ゲームプロフィール更新をパーティメンバーに通知（非同期で実行、エラーは無視）
    void notifyPartyMembersOfProfileUpdate(user.id);

    return NextResponse.json({
      success: true,
      message: 'ゲームプロフィールを更新しました',
      data: updatedProfile
    });
    
  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'update_game_profile'
    });
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
export const PUT = withAutoRestrictions(handlePUT);
