CREATE TABLE "accounting_closures" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "period_month" INTEGER NOT NULL,
    "period_year" INTEGER NOT NULL,
    "closed_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_by" UUID,
    "notes" TEXT,
    CONSTRAINT "accounting_closures_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_accounting_closures_period"
  ON "accounting_closures"("period_year", "period_month");
CREATE INDEX "idx_accounting_closures_closed_at"
  ON "accounting_closures"("closed_at");

ALTER TABLE "accounting_closures"
  ADD CONSTRAINT "accounting_closures_closed_by_fkey"
  FOREIGN KEY ("closed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;