-- AlterTable
-- 既存の配列データから最初の要素を取得して単一文字列に変換
-- 空配列の場合はNULLにする
ALTER TABLE "public"."users" 
  ALTER COLUMN "devices" TYPE TEXT USING (
    CASE 
      WHEN array_length("devices", 1) > 0 THEN "devices"[1]
      ELSE NULL
    END
  );

-- 配列型から単一のTEXT型に変更
ALTER TABLE "public"."users" 
  ALTER COLUMN "devices" DROP DEFAULT;

