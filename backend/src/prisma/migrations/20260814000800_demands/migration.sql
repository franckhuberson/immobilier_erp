CREATE TABLE IF NOT EXISTS "demands" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "client_id" UUID,
  "created_by" UUID NOT NULL,
  "demand_type" VARCHAR(50) NOT NULL,
  "description" TEXT NOT NULL,
  "amount" DECIMAL(15,2),
  "status" VARCHAR(30) NOT NULL DEFAULT 'nouvelle',
  "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "demands_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "demands_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON UPDATE NO ACTION ON DELETE SET NULL,
  CONSTRAINT "demands_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON UPDATE NO ACTION ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS "idx_demands_client" ON "demands"("client_id");
CREATE INDEX IF NOT EXISTS "idx_demands_created_by" ON "demands"("created_by");
CREATE INDEX IF NOT EXISTS "idx_demands_status" ON "demands"("status");
CREATE INDEX IF NOT EXISTS "idx_demands_created_at" ON "demands"("created_at");