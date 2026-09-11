ALTER TABLE "payment_periods"
  ADD COLUMN IF NOT EXISTS "contract_id" UUID,
  ADD COLUMN IF NOT EXISTS "tenant_id" UUID,
  ADD COLUMN IF NOT EXISTS "property_id" UUID,
  ADD COLUMN IF NOT EXISTS "due_date" DATE,
  ADD COLUMN IF NOT EXISTS "late_fee" DECIMAL(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "status" VARCHAR(20) DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS "paid_at" TIMESTAMP(6);

ALTER TABLE "reminders"
  ADD COLUMN IF NOT EXISTS "payment_period_id" UUID;

CREATE UNIQUE INDEX IF NOT EXISTS "uq_payment_periods_contract_year_month"
  ON "payment_periods"("contract_id", "year", "month");
CREATE INDEX IF NOT EXISTS "idx_payment_periods_contract"
  ON "payment_periods"("contract_id");
CREATE INDEX IF NOT EXISTS "idx_payment_periods_due_status"
  ON "payment_periods"("due_date", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "uq_reminders_period_type"
  ON "reminders"("payment_period_id", "reminder_type");
CREATE INDEX IF NOT EXISTS "idx_reminders_payment_period"
  ON "reminders"("payment_period_id");

ALTER TABLE "payment_periods"
  ADD CONSTRAINT "payment_periods_contract_id_fkey"
  FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "payment_periods"
  ADD CONSTRAINT "payment_periods_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "payment_periods"
  ADD CONSTRAINT "payment_periods_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "reminders"
  ADD CONSTRAINT "reminders_payment_period_id_fkey"
  FOREIGN KEY ("payment_period_id") REFERENCES "payment_periods"("id") ON DELETE CASCADE ON UPDATE NO ACTION;