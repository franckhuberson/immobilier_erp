ALTER TABLE "documents"
  ADD COLUMN "signature_stage" VARCHAR(30) DEFAULT 'unsigned',
  ADD COLUMN "client_signature" TEXT,
  ADD COLUMN "client_signed_at" TIMESTAMP(6),
  ADD COLUMN "director_signature" TEXT,
  ADD COLUMN "director_signed_at" TIMESTAMP(6);

CREATE INDEX "idx_documents_signature_stage" ON "documents"("signature_stage");