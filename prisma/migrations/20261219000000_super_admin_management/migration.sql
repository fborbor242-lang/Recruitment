ALTER TYPE "JobStatus" ADD VALUE IF NOT EXISTS 'ARCHIVED';

CREATE TYPE "CompanyStatus" AS ENUM (
    'PENDING_VERIFICATION',
    'VERIFIED',
    'REJECTED',
    'SUSPENDED'
);

ALTER TABLE "companies"
ADD COLUMN "status" "CompanyStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
ADD COLUMN "verificationReason" TEXT,
ADD COLUMN "verificationNotes" TEXT,
ADD COLUMN "verifiedAt" TIMESTAMP(3);

UPDATE "companies"
SET "status" = CASE
    WHEN "isVerified" = TRUE THEN 'VERIFIED'::"CompanyStatus"
    ELSE 'PENDING_VERIFICATION'::"CompanyStatus"
END;

UPDATE "companies"
SET "verifiedAt" = "updatedAt"
WHERE "isVerified" = TRUE;

ALTER TABLE "jobs"
ADD COLUMN "isFeatured" BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN "featuredUntil" TIMESTAMP(3),
ADD COLUMN "moderationReason" TEXT;

CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "adminRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "reason" TEXT,
    "previousData" JSONB,
    "newData" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

ALTER TABLE "audit_logs"
ADD CONSTRAINT "audit_logs_adminId_fkey"
FOREIGN KEY ("adminId") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "system_settings" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("key")
);

ALTER TABLE "system_settings"
ADD CONSTRAINT "system_settings_updatedById_fkey"
FOREIGN KEY ("updatedById") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TYPE "JobReportStatus" AS ENUM (
    'PENDING',
    'UNDER_INVESTIGATION',
    'RESOLVED',
    'DISMISSED'
);

CREATE TABLE "job_reports" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" "JobReportStatus" NOT NULL DEFAULT 'PENDING',
    "adminDecision" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "job_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "job_reports_status_createdAt_idx" ON "job_reports"("status", "createdAt");
CREATE INDEX "job_reports_jobId_idx" ON "job_reports"("jobId");

ALTER TABLE "job_reports"
ADD CONSTRAINT "job_reports_jobId_fkey"
FOREIGN KEY ("jobId") REFERENCES "jobs"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_reports"
ADD CONSTRAINT "job_reports_reporterId_fkey"
FOREIGN KEY ("reporterId") REFERENCES "users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_reports"
ADD CONSTRAINT "job_reports_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
