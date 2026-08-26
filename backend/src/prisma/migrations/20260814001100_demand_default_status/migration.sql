ALTER TABLE "demands" ALTER COLUMN "status" SET DEFAULT 'non_traite';
UPDATE "demands" SET "status" = 'non_traite' WHERE "status" = 'nouvelle';