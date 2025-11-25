import { NextRequest, NextResponse } from 'next/server'

import { parseJsonBody } from '@/lib/api-helpers'
import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler'
import { logger } from '@/lib/logger'
import { getEncounteredMembers } from '@/lib/partyUtils'
import { prisma } from '@/lib/prisma'

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    userId = user.id;
    const currentUserId = user.id;
    
    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      targetUserId?: string;
      rating?: 'up' | 'down';
      partyId?: string;
      skipEvaluation?: boolean;
    }>(request, 'party evaluate');

    if (parseError) {
      return parseError;
    }

    const { targetUserId, rating, partyId, skipEvaluation } = body

    // 評価スキップの場合（マッチ履歴からの評価または評価なしで退出）
    if (skipEvaluation) {
      // 評価なしで退出する場合（partyIdのみ指定）
      if (!targetUserId && !rating && partyId) {
        // パーティの存在確認
        const party = await prisma.party.findUnique({
          where: { id: partyId },
          include: {
            members: true
          }
        })

        if (!party) {
          return NextResponse.json({ error: 'パーティが見つかりません' }, { status: 404 })
        }

        // 自分の参加情報を取得
        const currentUserMember = party.members.find(member => member.userId === currentUserId)
        if (!currentUserMember) {
          return NextResponse.json({ error: 'このパーティに参加していません' }, { status: 400 })
        }

        // 評価なしで退出処理を実行
        // 自分の参加情報を取得
        const memberRecord = party.members.find(member => member.userId === currentUserId)
        if (!memberRecord) {
          return NextResponse.json({ error: '参加情報が見つかりません' }, { status: 400 })
        }

        // ホストかどうかを判定
        const isHost = party.hostId === currentUserId

        if (isHost) {
          // ホストの場合は新しいホストを選出
          const otherMembers = party.members.filter(member => 
            (member.leftAt === null || member.leftAt === undefined) && 
            member.userId !== currentUserId
          );

          if (otherMembers.length > 0) {
            // 最初のメンバーを新しいホストに
            const newHost = otherMembers[0];
            if (!newHost) {
              return NextResponse.json({ error: 'ホスト候補が見つかりません' }, { status: 400 })
            }
            await prisma.party.update({
              where: { id: partyId },
              data: { 
                hostId: newHost.userId,
                updatedAt: new Date()
              }
            });

            // 自分を退出させる
            await prisma.partyMember.update({
              where: { id: memberRecord.id },
              data: { leftAt: new Date() }
            });

            // マッチ履歴を作成（1ユーザー1パーティにつき1つ）
            await prisma.matchHistory.upsert({
              where: {
                partyId_userId: {
                  partyId: party.id,
                  userId: currentUserId
                }
              },
              update: {
                endedAt: new Date()
              },
              create: {
                partyId: party.id,
                userId: currentUserId,
                gameTitle: party.gameTitle,
                startAt: party.startAt,
                endedAt: new Date(),
                createdAt: new Date()
              }
            });

            return NextResponse.json({ 
              success: true, 
              message: '評価を完了し、パーティから退出しました',
              action: 'leave'
            });
          } else {
            // 最後のメンバーの場合はパーティを終了
            await prisma.partyMember.update({
              where: { id: memberRecord.id },
              data: { leftAt: new Date() }
            });

            // マッチ履歴を作成（1ユーザー1パーティにつき1つ）
            await prisma.matchHistory.upsert({
              where: {
                partyId_userId: {
                  partyId: party.id,
                  userId: currentUserId
                }
              },
              update: {
                endedAt: new Date()
              },
              create: {
                partyId: party.id,
                userId: currentUserId,
                gameTitle: party.gameTitle,
                startAt: party.startAt,
                endedAt: new Date(),
                createdAt: new Date()
              }
            });

            // パーティを終了状態に更新
            await prisma.party.update({
              where: { id: partyId },
              data: {
                partyStatus: 'closed',
                recruitmentStatus: null,
                terminationReason: 'ended',
                endedAt: new Date(),
                updatedAt: new Date()
              }
            });

            return NextResponse.json({ 
              success: true, 
              message: '評価を完了し、パーティを終了しました',
              action: 'disband'
            });
          }
        } else {
          // 通常のメンバー退出
          await prisma.partyMember.update({
            where: { id: memberRecord.id },
            data: { leftAt: new Date() }
          });

          // マッチ履歴を作成（1ユーザー1パーティにつき1つ）
          if (getEncounteredMembers(party, currentUserId).length > 0) {
            await prisma.matchHistory.upsert({
              where: {
                partyId_userId: {
                  partyId: party.id,
                  userId: currentUserId
                }
              },
              update: {
                endedAt: new Date()
              },
              create: {
                partyId: party.id,
                userId: currentUserId,
                gameTitle: party.gameTitle,
                startAt: party.startAt,
                endedAt: new Date(),
                createdAt: new Date()
              }
            });
          }

          // 退出通知を送信（遭遇した人にのみ）
          const encounteredMembers = getEncounteredMembers(party, currentUserId);
          const activeEncounteredMembers = encounteredMembers.filter(member => 
            (member.leftAt === null || member.leftAt === undefined)
          );

          if (activeEncounteredMembers.length > 0) {
            const userData = await prisma.user.findUnique({
              where: { id: currentUserId },
              select: { displayID: true, name: true }
            });

            const notificationPromises = activeEncounteredMembers.map(member => {
              return prisma.notification.create({
                data: {
                  userId: member.userId,
                  type: 'party_member_left',
                  title: 'メンバーが退出しました',
                  body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
                  linkUrl: `/home`,
                  metadata: {
                    partyId,
                    leftUserId: currentUserId,
                    leftUserDisplayId: userData?.displayID,
                    leftUserName: userData?.name
                  }
                }
              });
            });

            await Promise.all(notificationPromises);
          }

          return NextResponse.json({ 
            success: true, 
            message: '評価を完了し、パーティから退出しました',
            action: 'leave'
          });
        }
      }

      // マッチ履歴からの評価の場合は、パーティ情報なしで評価のみ処理
      if (!targetUserId || !rating) {
        return NextResponse.json({ error: '評価対象と評価値が必要です' }, { status: 400 })
      }

      if (!['up', 'down'].includes(rating)) {
        return NextResponse.json({ error: '無効な評価値です' }, { status: 400 })
      }

      // 自分を評価対象にすることはできない
      if (currentUserId === targetUserId) {
        return NextResponse.json({ error: '自分を評価することはできません' }, { status: 400 })
      }

      // 既存の関係を確認
      let userRelation = await prisma.userRelation.findFirst({
        where: {
          userId: currentUserId,
          targetUserId: targetUserId
        }
      })

      // 関係が存在しない場合は作成
      if (!userRelation) {
        userRelation = await prisma.userRelation.create({
          data: {
            userId: currentUserId,
            targetUserId: targetUserId,
            type: 'evaluated',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        })
      }

      // 評価を更新
      await prisma.userRelation.update({
        where: { id: userRelation.id },
        data: {
          partyReview: {
            rating,
            updatedAt: new Date().toISOString()
          },
          updatedAt: new Date().toISOString()
        }
      })

      // 既存の評価を取得してスコアの差分を計算
      const existingReview = userRelation.partyReview as { rating?: 'up' | 'down' } | null
      let scoreChange = 0
      let goodChange = 0
      let badChange = 0
      
      if (existingReview && existingReview.rating) {
        // 既存の評価を差し引く
        scoreChange -= existingReview.rating === 'up' ? 1 : -1
        if (existingReview.rating === 'up') {
          goodChange -= 1
        } else {
          badChange -= 1
        }
      }
      
      // 新しい評価を加算
      scoreChange += rating === 'up' ? 1 : -1
      if (rating === 'up') {
        goodChange += 1
      } else {
        badChange += 1
      }

      // 対象ユーザーの評価スコアを更新
      const targetUser = await prisma.userGameProfile.findUnique({
        where: { userId: targetUserId }
      })

      if (targetUser) {
        const newScore = Math.max(0, (targetUser.reputationScore || 0) + scoreChange)
        const newGoodEvaluations = Math.max(0, (targetUser.goodEvaluations || 0) + goodChange)
        const newBadEvaluations = Math.max(0, (targetUser.badEvaluations || 0) + badChange)

        await prisma.userGameProfile.update({
          where: { userId: targetUserId },
          data: {
            reputationScore: newScore,
            goodEvaluations: newGoodEvaluations,
            badEvaluations: newBadEvaluations,
            updatedAt: new Date().toISOString()
          }
        })
        
        logger.info('評価カウント更新成功（マッチ履歴）', {
          targetUserId,
          rating,
          newGoodEvaluations,
          newBadEvaluations
        });
      } else {
        logger.warn('評価対象のUserGameProfileが存在しません', {
          targetUserId,
          rating
        });
      }

      return NextResponse.json({ 
        success: true, 
        message: '評価を更新しました',
        action: 'evaluate_only',
        newScore: targetUser ? Math.max(0, (targetUser.reputationScore || 0) + scoreChange) : 0
      })
    }

    // 通常の評価の場合（パーティ退出時）
    if (!targetUserId || !rating) {
      return NextResponse.json({ error: '評価対象と評価値が必要です' }, { status: 400 })
    }

    if (!['up', 'down'].includes(rating)) {
      return NextResponse.json({ error: '無効な評価値です' }, { status: 400 })
    }

    // パーティIDが必要（通常の評価の場合のみ）
    if (!partyId) {
      return NextResponse.json({ error: 'パーティIDが必要です' }, { status: 400 })
    }

    // パーティの存在確認
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      include: {
        members: true
      }
    })

    if (!party) {
      return NextResponse.json({ error: 'パーティが見つかりません' }, { status: 404 })
    }

    // 自分の参加情報を取得
    const currentUserMember = party.members.find(member => member.userId === currentUserId)
    if (!currentUserMember) {
      return NextResponse.json({ error: 'このパーティに参加していません' }, { status: 400 })
    }

    // 対象ユーザーの参加情報を取得
    const targetUserMember = party.members.find(member => member.userId === targetUserId)
    if (!targetUserMember) {
      return NextResponse.json({ error: '無効な評価対象です' }, { status: 400 })
    }

    // 評価対象者の判定（退出時点でパーティにいる人かチェック）
    // 現在のシステムでは退出時に評価するので、その時点でパーティにいる全員を評価可能
    const isTargetInParty = targetUserMember && targetUserMember.userId !== currentUserId
    
    if (!isTargetInParty) {
      return NextResponse.json({ error: '無効な評価対象です' }, { status: 400 })
    }

    // 自分を評価対象にすることはできない
    if (currentUserId === targetUserId) {
      return NextResponse.json({ error: '自分を評価することはできません' }, { status: 400 })
    }

    // 既存の関係を確認
    let userRelation = await prisma.userRelation.findFirst({
      where: {
        userId: currentUserId,
        targetUserId: targetUserId
      }
    })

    // 関係が存在しない場合は作成
    if (!userRelation) {
      userRelation = await prisma.userRelation.create({
        data: {
          userId: currentUserId,
          targetUserId: targetUserId,
          type: 'evaluated',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      })
    }

    // 評価を更新
    await prisma.userRelation.update({
      where: { id: userRelation.id },
      data: {
        partyReview: {
          rating,
          updatedAt: new Date().toISOString()
        },
        updatedAt: new Date().toISOString()
      }
    })

    // 既存の評価を取得してスコアの差分を計算
    const existingReview = userRelation.partyReview as { rating?: 'up' | 'down' } | null
    let scoreChange = 0
    let goodChange = 0
    let badChange = 0
    
    if (existingReview && existingReview.rating) {
      // 既存の評価を差し引く
      scoreChange -= existingReview.rating === 'up' ? 1 : -1
      if (existingReview.rating === 'up') {
        goodChange -= 1
      } else {
        badChange -= 1
      }
    }
    
    // 新しい評価を加算
    scoreChange += rating === 'up' ? 1 : -1
    if (rating === 'up') {
      goodChange += 1
    } else {
      badChange += 1
    }

    // 対象ユーザーの評価スコアを更新
    const targetUser = await prisma.userGameProfile.findUnique({
      where: { userId: targetUserId }
    })

    if (targetUser) {
      const newScore = Math.max(0, (targetUser.reputationScore || 0) + scoreChange)
      const newGoodEvaluations = Math.max(0, (targetUser.goodEvaluations || 0) + goodChange)
      const newBadEvaluations = Math.max(0, (targetUser.badEvaluations || 0) + badChange)

      await prisma.userGameProfile.update({
        where: { userId: targetUserId },
        data: {
          reputationScore: newScore,
          goodEvaluations: newGoodEvaluations,
          badEvaluations: newBadEvaluations,
          updatedAt: new Date().toISOString()
        }
      })
    }

    // パーティを評価済みにマーク
    await prisma.party.update({
      where: { id: partyId },
      data: {
        isRated: true,
        updatedAt: new Date().toISOString()
      }
    })

    // 評価完了後の退出処理
    const memberRecord = party.members.find(member => 
      member.userId === currentUserId && (member.leftAt === null || member.leftAt === undefined)
    );

    if (memberRecord) {
      // アクティブメンバー数を計算
      const activeMembers = party.members?.filter(member => 
        member.leftAt === null || member.leftAt === undefined
      ) || [];
      const activeMemberCount = activeMembers.length;

      // 最後のメンバーが退出する場合はパーティを終了
      if (activeMemberCount === 1) {
        // 自分のマッチ履歴を作成（1ユーザー1パーティにつき1つ）
        if (getEncounteredMembers(party, currentUserId).length > 0) {
          await prisma.matchHistory.upsert({
            where: {
              partyId_userId: {
                partyId: party.id,
                userId: currentUserId
              }
            },
            update: {
              endedAt: new Date()
            },
            create: {
              partyId: party.id,
              userId: currentUserId, // 自分のマッチ履歴として作成
              gameTitle: party.gameTitle,
              startAt: party.startAt,
              endedAt: new Date(),
              createdAt: new Date()
            }
          });
        }

        // パーティを終了状態に更新（削除しない）
        await prisma.party.update({
          where: { id: partyId },
          data: {
            partyStatus: 'closed',
            recruitmentStatus: null,
            terminationReason: 'ended',
            endedAt: new Date(),
            updatedAt: new Date()
          }
        });

        // セキュリティログ
        logger.database('UPDATE', 'parties', { userId: currentUserId, recordCount: 1 });
        logger.userAction('party_ended', currentUserId, 'party', {
          partyId: partyId,
          gameTitle: party.gameTitle,
          hostId: party.hostId
        });

        return NextResponse.json({ 
          success: true, 
          message: '評価を完了し、パーティを解散しました',
          action: 'disband',
          newScore: targetUser ? Math.max(0, (targetUser.reputationScore || 0) + scoreChange) : 0
        });
      }

      // ホストが退出する場合は、最古参メンバーをホストに昇格
      if (party.hostId === currentUserId) {
        // 参加順でソートして最古参メンバーを取得
        const remainingMembers = party.members
          .filter(member => 
            member.userId !== currentUserId && (member.leftAt === null || member.leftAt === undefined)
          )
          .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());

        const newHost = remainingMembers[0];

        // 新しいホストが存在する場合のみホスト権限移譲を実行
        if (newHost) {
          // トランザクションでホスト権限移譲とメンバー退出を同時に実行
          await prisma.$transaction([
            // ホスト権限を移譲（成立フラグは変更しない）
            prisma.party.update({
              where: { id: partyId },
              data: { 
                hostId: newHost.userId
              }
            }),
            // 現在のホストを退出状態にする
            prisma.partyMember.update({
              where: { id: memberRecord.id },
              data: { leftAt: new Date() }
            })
          ]);

          // ホスト退出通知を送信（遭遇した人にのみ）
          const encounteredMembers = getEncounteredMembers(party, currentUserId);
          const activeEncounteredMembers = encounteredMembers.filter(member => 
            (member.leftAt === null || member.leftAt === undefined)
          );

          if (activeEncounteredMembers.length > 0) {
            // ユーザー情報を取得
            const userData = await prisma.user.findUnique({
              where: { id: currentUserId },
              select: { displayID: true, name: true }
            });

            const notificationPromises = activeEncounteredMembers.map(member => {
              return prisma.notification.create({
                data: {
                  userId: member.userId,
                  type: 'party_member_left',
                  title: 'メンバーが退出しました',
                  body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
                  linkUrl: `/home`,
                  metadata: {
                    partyId,
                    leftUserId: currentUserId,
                    leftUserDisplayId: userData?.displayID,
                    leftUserName: userData?.name
                  }
                }
              });
            });

            await Promise.all(notificationPromises);
          }

          // 自分のマッチ履歴を作成（1ユーザー1パーティにつき1つ）
          if (getEncounteredMembers(party, currentUserId).length > 0) {
            await prisma.matchHistory.upsert({
              where: {
                partyId_userId: {
                  partyId: party.id,
                  userId: currentUserId
                }
              },
              update: {
                endedAt: new Date()
              },
              create: {
                partyId: party.id,
                userId: currentUserId, // 自分のマッチ履歴として作成
                gameTitle: party.gameTitle,
                startAt: party.startAt,
                endedAt: new Date(),
                createdAt: new Date()
              }
            });
          }
        } else {
          // 新しいホストが存在しない場合（最後のメンバー）はパーティを終了
          // 自分のマッチ履歴を作成（1ユーザー1パーティにつき1つ）
          if (getEncounteredMembers(party, currentUserId).length > 0) {
            await prisma.matchHistory.upsert({
              where: {
                partyId_userId: {
                  partyId: party.id,
                  userId: currentUserId
                }
              },
              update: {
                endedAt: new Date()
              },
              create: {
                partyId: party.id,
                userId: currentUserId, // 自分のマッチ履歴として作成
                gameTitle: party.gameTitle,
                startAt: party.startAt,
                endedAt: new Date(),
                createdAt: new Date()
              }
            });
          }

          // パーティを終了状態に更新（削除しない）
          await prisma.party.update({
            where: { id: partyId },
             data: {
               partyStatus: 'closed',
               recruitmentStatus: null,
               terminationReason: 'ended',
               endedAt: new Date(),
               updatedAt: new Date()
             }
          });

          return NextResponse.json({ 
            success: true, 
            message: '評価を完了し、パーティを終了しました',
            action: 'disband',
            newScore: targetUser ? Math.max(0, (targetUser.reputationScore || 0) + scoreChange) : 0
          });
        }
      } else {
        // 通常のメンバー退出
        await prisma.partyMember.update({
          where: { id: memberRecord.id },
          data: { leftAt: new Date() }
        });

        // 自分のマッチ履歴を作成（1ユーザー1パーティにつき1つ）
        if (getEncounteredMembers(party, currentUserId).length > 0) {
          await prisma.matchHistory.upsert({
            where: {
              partyId_userId: {
                partyId: party.id,
                userId: currentUserId
              }
            },
            update: {
              endedAt: new Date()
            },
            create: {
              partyId: party.id,
              userId: currentUserId, // 自分のマッチ履歴として作成
              gameTitle: party.gameTitle,
              startAt: party.startAt,
              endedAt: new Date(),
              createdAt: new Date()
            }
          });
        }

        // 退出通知を送信（遭遇した人にのみ）
        const encounteredMembers = getEncounteredMembers(party, currentUserId);
        const activeEncounteredMembers = encounteredMembers.filter(member => 
          (member.leftAt === null || member.leftAt === undefined)
        );

        if (activeEncounteredMembers.length > 0) {
          // ユーザー情報を取得
          const userData = await prisma.user.findUnique({
            where: { id: currentUserId },
            select: { displayID: true, name: true }
          });

          const notificationPromises = activeEncounteredMembers.map(member => {
            return prisma.notification.create({
              data: {
                userId: member.userId,
                type: 'party_member_left',
                title: 'メンバーが退出しました',
                body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
                linkUrl: `/home`,
                metadata: {
                  partyId,
                  leftUserId: currentUserId,
                  leftUserDisplayId: userData?.displayID,
                  leftUserName: userData?.name
                }
              }
            });
          });

          await Promise.all(notificationPromises);
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: '評価を完了し、パーティから退出しました',
      action: 'leave',
      newScore: targetUser ? Math.max(0, (targetUser.reputationScore || 0) + scoreChange) : 0
    })

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'party_evaluate'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
