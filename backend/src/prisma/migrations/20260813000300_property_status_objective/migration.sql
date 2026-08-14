ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "objective" VARCHAR(50);

ALTER TABLE "properties" DROP CONSTRAINT IF EXISTS "properties_status_check";

UPDATE "properties"
SET "objective" = CASE "status"
  WHEN 'loue' THEN 'loue'
  WHEN 'en_vente' THEN 'en_vente'
  WHEN 'en_travaux' THEN 'en_travaux'
  ELSE "objective"
END,
"status" = CASE
  WHEN "status" = 'vacant' THEN 'disponible'
  ELSE 'non_disponible'
END;

ALTER TABLE "properties" ADD CONSTRAINT "properties_status_check" CHECK ("status" IN ('disponible', 'non_disponible'));
ALTER TABLE "properties" ADD CONSTRAINT "properties_objective_check" CHECK ("objective" IS NULL OR "objective" IN ('loue', 'en_vente', 'en_travaux'));