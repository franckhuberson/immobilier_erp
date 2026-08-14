ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "composition" VARCHAR(80);
ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "unit_count" INTEGER DEFAULT 1;
ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "parent_id" UUID;
CREATE INDEX IF NOT EXISTS "idx_properties_parent" ON "properties"("parent_id");
DO $$ BEGIN
  ALTER TABLE "properties" ADD CONSTRAINT "properties_parent_id_fkey"
    FOREIGN KEY ("parent_id") REFERENCES "properties"("id") ON UPDATE NO ACTION ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;