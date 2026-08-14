-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "accounting_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entry_date" DATE NOT NULL,
    "account_number" VARCHAR(20) NOT NULL,
    "account_name" VARCHAR(255),
    "description" TEXT,
    "debit_amount" DECIMAL(15,2) DEFAULT 0,
    "credit_amount" DECIMAL(15,2) DEFAULT 0,
    "reference" VARCHAR(100),
    "entry_type" VARCHAR(50),
    "source_id" UUID,
    "source_type" VARCHAR(50),
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounting_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID,
    "property_id" UUID,
    "appointment_type" VARCHAR(50),
    "appointment_date" TIMESTAMP(6) NOT NULL,
    "duration_minutes" INTEGER DEFAULT 30,
    "status" VARCHAR(50) DEFAULT 'scheduled',
    "agent_id" UUID,
    "notes" TEXT,
    "feedback" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "action" VARCHAR(50) NOT NULL,
    "table_name" VARCHAR(100),
    "record_id" UUID,
    "old_data" JSONB,
    "new_data" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID,
    "caller_name" VARCHAR(200),
    "caller_phone" VARCHAR(20),
    "call_direction" VARCHAR(20),
    "call_date" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "duration_seconds" INTEGER,
    "summary" TEXT,
    "action_required" TEXT,
    "follow_up_date" DATE,
    "handled_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clients" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255),
    "client_type" VARCHAR(50),
    "status" VARCHAR(50) DEFAULT 'prospect',
    "source" VARCHAR(50),
    "preferred_property_type" VARCHAR(50),
    "preferred_city" VARCHAR(100),
    "budget_min" DECIMAL(15,2),
    "budget_max" DECIMAL(15,2),
    "urgency" VARCHAR(20),
    "notes" TEXT,
    "assigned_to" UUID,
    "registered_by" UUID,
    "last_contact_date" DATE,
    "next_follow_up_date" DATE,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contracts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" VARCHAR(50) NOT NULL,
    "contract_type" VARCHAR(50) NOT NULL,
    "property_id" UUID,
    "tenant_id" UUID,
    "owner_id" UUID,
    "client_id" UUID,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "status" VARCHAR(50) DEFAULT 'draft',
    "total_amount" DECIMAL(15,2),
    "commission_amount" DECIMAL(15,2),
    "agent_commission" DECIMAL(15,2),
    "agent_id" UUID,
    "document_url" TEXT,
    "signed_at" TIMESTAMP(6),
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "contract_id" UUID,
    "document_url" TEXT NOT NULL,
    "document_type" VARCHAR(50),
    "file_name" VARCHAR(255),
    "file_size" INTEGER,
    "mime_type" VARCHAR(100),
    "uploaded_by" UUID,
    "uploaded_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "is_signed" BOOLEAN DEFAULT false,
    "signed_at" TIMESTAMP(6),

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255),
    "phone" VARCHAR(20),
    "position" VARCHAR(100),
    "contract_type" VARCHAR(50),
    "start_date" DATE,
    "end_date" DATE,
    "base_salary" DECIMAL(15,2) NOT NULL,
    "benefits" TEXT,
    "family_situation" VARCHAR(50),
    "number_of_children" INTEGER DEFAULT 0,
    "cnps_number" VARCHAR(50),
    "is_active" BOOLEAN DEFAULT true,
    "notes" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "recipient_id" UUID,
    "notification_type" VARCHAR(50),
    "channel" VARCHAR(20),
    "subject" VARCHAR(255),
    "body" TEXT,
    "sent_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "delivered_at" TIMESTAMP(6),
    "read_at" TIMESTAMP(6),
    "status" VARCHAR(20) DEFAULT 'pending',
    "error_message" TEXT,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owners" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255),
    "address" TEXT,
    "id_card_number" VARCHAR(50),
    "id_card_photo_url" TEXT,
    "bank_account_info" TEXT,
    "management_fee_rate" DECIMAL(5,2) DEFAULT 10.00,
    "is_active" BOOLEAN DEFAULT true,
    "notes" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "owners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "contract_id" UUID,
    "tenant_id" UUID,
    "property_id" UUID,
    "owner_id" UUID,
    "amount" DECIMAL(15,2) NOT NULL,
    "payment_date" DATE NOT NULL,
    "payment_method" VARCHAR(50),
    "reference" VARCHAR(100),
    "payment_type" VARCHAR(50),
    "recorded_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payrolls" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "employee_id" UUID,
    "period_month" INTEGER NOT NULL,
    "period_year" INTEGER NOT NULL,
    "gross_salary" DECIMAL(15,2) NOT NULL,
    "cnps_employee" DECIMAL(15,2),
    "its_tax" DECIMAL(15,2),
    "net_salary" DECIMAL(15,2) NOT NULL,
    "employer_cnps" DECIMAL(15,2),
    "document_url" TEXT,
    "generated_by" UUID,
    "generated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "is_validated" BOOLEAN DEFAULT false,
    "validated_by" UUID,
    "validated_at" TIMESTAMP(6),

    CONSTRAINT "payrolls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" VARCHAR(50) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "address" TEXT NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "property_type" VARCHAR(50) NOT NULL,
    "status" VARCHAR(50) DEFAULT 'vacant',
    "surface" DOUBLE PRECISION,
    "monthly_rent" DECIMAL(15,2),
    "sale_price" DECIMAL(15,2),
    "owner_id" UUID,
    "management_status" VARCHAR(50) DEFAULT 'full_management',
    "photos" TEXT[],
    "description" TEXT,
    "is_featured" BOOLEAN DEFAULT false,
    "views_count" INTEGER DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reminders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID,
    "property_id" UUID,
    "reminder_type" VARCHAR(50),
    "sent_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "sent_via" VARCHAR(20),
    "message" TEXT,
    "status" VARCHAR(20) DEFAULT 'sent',

    CONSTRAINT "reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255),
    "id_card_number" VARCHAR(50),
    "id_card_photo_url" TEXT,
    "guarantor_name" VARCHAR(200),
    "guarantor_phone" VARCHAR(20),
    "current_property_id" UUID,
    "reliability_score" INTEGER DEFAULT 0,
    "notes" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "role" VARCHAR(50) NOT NULL,
    "is_active" BOOLEAN DEFAULT true,
    "last_login" TIMESTAMP(6),
    "preferred_channel" VARCHAR(20) DEFAULT 'whatsapp',
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_accounting_account" ON "accounting_entries"("account_number");

-- CreateIndex
CREATE INDEX "idx_accounting_created_by" ON "accounting_entries"("created_by");

-- CreateIndex
CREATE INDEX "idx_accounting_date" ON "accounting_entries"("entry_date");

-- CreateIndex
CREATE INDEX "idx_accounting_source" ON "accounting_entries"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "idx_appointments_agent" ON "appointments"("agent_id");

-- CreateIndex
CREATE INDEX "idx_appointments_client" ON "appointments"("client_id");

-- CreateIndex
CREATE INDEX "idx_appointments_date" ON "appointments"("appointment_date");

-- CreateIndex
CREATE INDEX "idx_appointments_property" ON "appointments"("property_id");

-- CreateIndex
CREATE INDEX "idx_appointments_status" ON "appointments"("status");

-- CreateIndex
CREATE INDEX "idx_audit_action" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "idx_audit_created_at" ON "audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "idx_audit_table" ON "audit_logs"("table_name");

-- CreateIndex
CREATE INDEX "idx_audit_user" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "idx_calls_client" ON "call_logs"("client_id");

-- CreateIndex
CREATE INDEX "idx_calls_date" ON "call_logs"("call_date");

-- CreateIndex
CREATE INDEX "idx_calls_handled_by" ON "call_logs"("handled_by");

-- CreateIndex
CREATE INDEX "idx_clients_assigned_to" ON "clients"("assigned_to");

-- CreateIndex
CREATE INDEX "idx_clients_follow_up" ON "clients"("next_follow_up_date");

-- CreateIndex
CREATE INDEX "idx_clients_name" ON "clients"("last_name", "first_name");

-- CreateIndex
CREATE INDEX "idx_clients_phone" ON "clients"("phone");

-- CreateIndex
CREATE INDEX "idx_clients_registered_by" ON "clients"("registered_by");

-- CreateIndex
CREATE INDEX "idx_clients_status" ON "clients"("status");

-- CreateIndex
CREATE UNIQUE INDEX "contracts_reference_key" ON "contracts"("reference");

-- CreateIndex
CREATE INDEX "idx_contracts_agent" ON "contracts"("agent_id");

-- CreateIndex
CREATE INDEX "idx_contracts_client" ON "contracts"("client_id");

-- CreateIndex
CREATE INDEX "idx_contracts_dates" ON "contracts"("start_date", "end_date");

-- CreateIndex
CREATE INDEX "idx_contracts_owner" ON "contracts"("owner_id");

-- CreateIndex
CREATE INDEX "idx_contracts_property" ON "contracts"("property_id");

-- CreateIndex
CREATE INDEX "idx_contracts_reference" ON "contracts"("reference");

-- CreateIndex
CREATE INDEX "idx_contracts_status" ON "contracts"("status");

-- CreateIndex
CREATE INDEX "idx_contracts_tenant" ON "contracts"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_contracts_type" ON "contracts"("contract_type");

-- CreateIndex
CREATE INDEX "idx_documents_contract" ON "documents"("contract_id");

-- CreateIndex
CREATE INDEX "idx_documents_type" ON "documents"("document_type");

-- CreateIndex
CREATE INDEX "idx_documents_uploaded_by" ON "documents"("uploaded_by");

-- CreateIndex
CREATE INDEX "idx_employees_created_by" ON "employees"("created_by");

-- CreateIndex
CREATE INDEX "idx_employees_is_active" ON "employees"("is_active");

-- CreateIndex
CREATE INDEX "idx_employees_name" ON "employees"("last_name", "first_name");

-- CreateIndex
CREATE INDEX "idx_notifications_recipient" ON "notifications"("recipient_id");

-- CreateIndex
CREATE INDEX "idx_notifications_sent_at" ON "notifications"("sent_at");

-- CreateIndex
CREATE INDEX "idx_notifications_status" ON "notifications"("status");

-- CreateIndex
CREATE INDEX "idx_notifications_type" ON "notifications"("notification_type");

-- CreateIndex
CREATE INDEX "idx_owners_created_by" ON "owners"("created_by");

-- CreateIndex
CREATE INDEX "idx_owners_is_active" ON "owners"("is_active");

-- CreateIndex
CREATE INDEX "idx_owners_name" ON "owners"("last_name", "first_name");

-- CreateIndex
CREATE INDEX "idx_owners_phone" ON "owners"("phone");

-- CreateIndex
CREATE INDEX "idx_payments_contract" ON "payments"("contract_id");

-- CreateIndex
CREATE INDEX "idx_payments_date" ON "payments"("payment_date");

-- CreateIndex
CREATE INDEX "idx_payments_owner" ON "payments"("owner_id");

-- CreateIndex
CREATE INDEX "idx_payments_property" ON "payments"("property_id");

-- CreateIndex
CREATE INDEX "idx_payments_recorded_by" ON "payments"("recorded_by");

-- CreateIndex
CREATE INDEX "idx_payments_tenant" ON "payments"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_payrolls_employee" ON "payrolls"("employee_id");

-- CreateIndex
CREATE INDEX "idx_payrolls_generated_by" ON "payrolls"("generated_by");

-- CreateIndex
CREATE INDEX "idx_payrolls_period" ON "payrolls"("period_year", "period_month");

-- CreateIndex
CREATE UNIQUE INDEX "properties_reference_key" ON "properties"("reference");

-- CreateIndex
CREATE INDEX "idx_properties_created_by" ON "properties"("created_by");

-- CreateIndex
CREATE INDEX "idx_properties_management" ON "properties"("management_status");

-- CreateIndex
CREATE INDEX "idx_properties_owner" ON "properties"("owner_id");

-- CreateIndex
CREATE INDEX "idx_properties_reference" ON "properties"("reference");

-- CreateIndex
CREATE INDEX "idx_properties_status" ON "properties"("status");

-- CreateIndex
CREATE INDEX "idx_properties_type" ON "properties"("property_type");

-- CreateIndex
CREATE INDEX "idx_reminders_property" ON "reminders"("property_id");

-- CreateIndex
CREATE INDEX "idx_reminders_sent_at" ON "reminders"("sent_at");

-- CreateIndex
CREATE INDEX "idx_reminders_tenant" ON "reminders"("tenant_id");

-- CreateIndex
CREATE INDEX "idx_reminders_type" ON "reminders"("reminder_type");

-- CreateIndex
CREATE INDEX "idx_tenants_created_by" ON "tenants"("created_by");

-- CreateIndex
CREATE INDEX "idx_tenants_current_property" ON "tenants"("current_property_id");

-- CreateIndex
CREATE INDEX "idx_tenants_name" ON "tenants"("last_name", "first_name");

-- CreateIndex
CREATE INDEX "idx_tenants_phone" ON "tenants"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_email" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_is_active" ON "users"("is_active");

-- CreateIndex
CREATE INDEX "idx_users_role" ON "users"("role");

-- AddForeignKey
ALTER TABLE "accounting_entries" ADD CONSTRAINT "accounting_entries_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_handled_by_fkey" FOREIGN KEY ("handled_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_registered_by_fkey" FOREIGN KEY ("registered_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "owners" ADD CONSTRAINT "owners_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_generated_by_fkey" FOREIGN KEY ("generated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_validated_by_fkey" FOREIGN KEY ("validated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

