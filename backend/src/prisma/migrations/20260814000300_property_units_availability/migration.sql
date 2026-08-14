ALTER TABLE "property_units" ADD COLUMN IF NOT EXISTS "available_quantity" INTEGER NOT NULL DEFAULT 1;
UPDATE "property_units" SET "available_quantity" = "quantity" WHERE "available_quantity" = 1 AND "quantity" > 1;
ALTER TABLE "property_units" ADD CONSTRAINT "property_units_available_quantity_check" CHECK ("available_quantity" >= 0 AND "available_quantity" <= "quantity");