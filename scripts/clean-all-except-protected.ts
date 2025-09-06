import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env.local' });

const prisma = new PrismaClient();
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const PROTECTED_EMAIL = 'tasu9ex@icloud.com';

async function cleanAllExceptProtected() {
  console.log('🧹 保護対象ユーザー以外を全て削除中...');
  
  try {
    // 1. Prisma DBから保護対象以外を削除
    console.log('🗑️ Prisma DBから保護対象以外を削除中...');
    
    // パーティを先に削除（外部キー制約のため）
    await prisma.party.deleteMany({
      where: {
        host: {
          email: {
            not: PROTECTED_EMAIL
          }
        }
      }
    });
    console.log('✅ パーティ削除完了');
    
    // ユーザー関連データを削除
    await prisma.userGameId.deleteMany({
      where: {
        user: {
          user: {
            email: {
              not: PROTECTED_EMAIL
            }
          }
        }
      }
    });
    
    await prisma.userVcId.deleteMany({
      where: {
        user: {
          user: {
            email: {
              not: PROTECTED_EMAIL
            }
          }
        }
      }
    });
    
    await prisma.userGameProfile.deleteMany({
      where: {
        user: {
          email: {
            not: PROTECTED_EMAIL
          }
        }
      }
    });
    
    await prisma.userSettings.deleteMany({
      where: {
        user: {
          email: {
            not: PROTECTED_EMAIL
          }
        }
      }
    });
    
    await prisma.userAccount.deleteMany({
      where: {
        user: {
          email: {
            not: PROTECTED_EMAIL
          }
        }
      }
    });
    
    // ユーザーを削除
    const deletedUsers = await prisma.user.deleteMany({
      where: {
        email: {
          not: PROTECTED_EMAIL
        }
      }
    });
    
    console.log(`✅ Prisma DB削除完了: ${deletedUsers.count}人のユーザーを削除`);
    
    // 2. Supabase Authから保護対象以外を削除
    console.log('🗑️ Supabase Authから保護対象以外を削除中...');
    
    const { data: authUsers, error: authListError } = await supabase.auth.admin.listUsers();
    if (authListError) {
      console.error('❌ Supabase Authユーザーリスト取得エラー:', authListError);
      return;
    }
    
    let deletedAuthCount = 0;
    for (const user of authUsers.users) {
      if (user.email !== PROTECTED_EMAIL) {
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
        if (deleteError) {
          console.error(`❌ Supabase Authユーザー削除エラー (${user.email}):`, deleteError);
        } else {
          deletedAuthCount++;
        }
      }
    }
    
    console.log(`✅ Supabase Auth削除完了: ${deletedAuthCount}人のユーザーを削除`);
    
    // 3. 最終確認
    const remainingPrismaUsers = await prisma.user.count();
    const { data: remainingAuthUsers } = await supabase.auth.admin.listUsers();
    
    console.log('\n📊 削除結果:');
    console.log(`   - Prisma DB残存ユーザー: ${remainingPrismaUsers}人`);
    console.log(`   - Supabase Auth残存ユーザー: ${remainingAuthUsers?.users?.length || 0}人`);
    
    if (remainingPrismaUsers === 1 && remainingAuthUsers?.users?.length === 1) {
      console.log('✅ 保護対象ユーザーのみが残存しています');
    } else {
      console.log('⚠️ 予期しない結果です');
    }
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanAllExceptProtected().catch(console.error);
