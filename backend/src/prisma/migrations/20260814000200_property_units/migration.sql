CREATE TABLE IF NOT EXISTS "property_units" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "property_id" UUID NOT NULL,
  "composition" VARCHAR(80) NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "property_units_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "property_units_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "property_units_quantity_check" CHECK ("quantity" > 0)
);
CREATE INDEX IF NOT EXISTS "idx_property_units_property" ON "property_units"("property_id");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_property_units_composition" ON "property_units"("property_id", "composition");