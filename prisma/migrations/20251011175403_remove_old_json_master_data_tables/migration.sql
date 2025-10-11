-- 古いJSON型マスターデータテーブルを削除
-- 新しい構造化テーブルへの移行が完了したため、これらは不要になりました

-- DropTable
DROP TABLE IF EXISTS "public"."game_rank_infos";

-- DropTable
DROP TABLE IF EXISTS "public"."role_definitions";

-- DropTable
DROP TABLE IF EXISTS "public"."game_modes";

-- DropTable
DROP TABLE IF EXISTS "public"."game_max_members";

-- DropTable
DROP TABLE IF EXISTS "public"."game_style_tags";

