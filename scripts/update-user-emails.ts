import { PrismaClient } from '@prisma/client';
import { createServerSupabaseClient } from '../src/lib/supabase';

const prisma = new PrismaClient();

async function updateUserEmails() {
  try {
    console.log('Starting email update process...');
    
    // 既存のユーザーを取得
    const users = await prisma.user.findMany({
      where: {
        email: null
      },
      select: {
        id: true,
        displayID: true,
        name: true
      }
    });

    console.log(`Found ${users.length} users without email`);

    const supabase = createServerSupabaseClient();

    for (const user of users) {
      try {
        // Supabaseからユーザー情報を取得
        const { data: authUser, error } = await supabase.auth.admin.getUserById(user.id);
        
        if (error || !authUser.user) {
          console.log(`Could not find auth user for ${user.displayID}:`, error?.message);
          continue;
        }

        if (authUser.user.email) {
          // データベースのユーザーにemailを更新
          await prisma.user.update({
            where: { id: user.id },
            data: { email: authUser.user.email }
          });
          
          console.log(`Updated email for ${user.displayID}: ${authUser.user.email}`);
        }
      } catch (error) {
        console.error(`Error updating user ${user.displayID}:`, error);
      }
    }

    console.log('Email update process completed');
  } catch (error) {
    console.error('Error in email update process:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateUserEmails();
