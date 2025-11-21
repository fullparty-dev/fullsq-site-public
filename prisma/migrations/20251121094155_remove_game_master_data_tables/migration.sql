-- ゲーム関連マスターデータテーブルを削除
-- データは静的ファイル（src/lib/masterData）に移行済み

-- 子テーブルを先に削除（外部キー制約があるため）
-- MaxMembersRuleはGameとGameModeInfoの両方を参照しているため、最初に削除
DROP TABLE IF EXISTS "public"."max_members_rules" CASCADE;

-- 次にGameModeInfoを削除（Gameを参照）
DROP TABLE IF EXISTS "public"."game_modes_info" CASCADE;

-- Gameを参照する子テーブルを削除
DROP TABLE IF EXISTS "public"."style_tags" CASCADE;
DROP TABLE IF EXISTS "public"."ranks" CASCADE;
DROP TABLE IF EXISTS "public"."roles" CASCADE;

-- 親テーブル（Game）を削除
DROP TABLE IF EXISTS "public"."games" CASCADE;

-- 独立テーブル（外部キー参照なし）
DROP TABLE IF EXISTS "public"."devices" CASCADE;
DROP TABLE IF EXISTS "public"."vc_tools" CASCADE;
DROP TABLE IF EXISTS "public"."age_groups" CASCADE;
