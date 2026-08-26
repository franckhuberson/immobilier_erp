UPDATE "demands" SET "status" = 'non_traite' WHERE "status" = 'nouvelle';
ALTER TABLE "demands" ADD CONSTRAINT "demands_status_check" CHECK ("status" IN ('traite', 'non_traite', 'annulee'));