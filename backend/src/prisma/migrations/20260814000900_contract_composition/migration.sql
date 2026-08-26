ALTER TABLE "contracts" ADD COLUMN IF NOT EXISTS "composition_id" UUID;
ALTER TABLE "contracts" ADD COLUMN IF NOT EXISTS "composition_quantity" INTEGER;
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_composition_id_fkey" FOREIGN KEY ("composition_id") REFERENCES "property_units"("id") ON UPDATE NO ACTION ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS "idx_contracts_composition" ON "contracts"("composition_id");