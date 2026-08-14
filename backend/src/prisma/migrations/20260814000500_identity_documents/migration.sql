ALTER TABLE "owners" ADD COLUMN IF NOT EXISTS "id_document_type" VARCHAR(20);
ALTER TABLE "owners" ADD COLUMN IF NOT EXISTS "id_card_front_url" TEXT;
ALTER TABLE "owners" ADD COLUMN IF NOT EXISTS "id_card_back_url" TEXT;
ALTER TABLE "clients" ADD COLUMN IF NOT EXISTS "id_document_type" VARCHAR(20);
ALTER TABLE "clients" ADD COLUMN IF NOT EXISTS "id_card_front_url" TEXT;
ALTER TABLE "clients" ADD COLUMN IF NOT EXISTS "id_card_back_url" TEXT;