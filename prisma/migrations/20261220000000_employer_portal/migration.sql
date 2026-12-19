ALTER TYPE "JobStatus" ADD VALUE IF NOT EXISTS 'DRAFT' BEFORE 'PENDING';
ALTER TYPE "CompanyStatus" ADD VALUE IF NOT EXISTS 'UNDER_REVIEW' AFTER 'PENDING_VERIFICATION';
ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'INTERVIEW_SCHEDULED' AFTER 'SHORTLISTED';
ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'INTERVIEWED' AFTER 'INTERVIEW_SCHEDULED';
ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'ASSESSMENT' AFTER 'INTERVIEWED';
ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'OFFERED' AFTER 'ASSESSMENT';

ALTER TABLE "users"
  ADD COLUMN "notificationPreferences" JSONB,
  ADD COLUMN "accountClosureRequestedAt" TIMESTAMP(3);

ALTER TABLE "companies"
  ADD COLUMN "organizationType" TEXT,
  ADD COLUMN "address" TEXT,
  ADD COLUMN "contactEmail" TEXT,
  ADD COLUMN "contactPhone" TEXT,
  ADD COLUMN "logoFileName" TEXT;

ALTER TABLE "jobs"
  ADD COLUMN "responsibilities" TEXT,
  ADD COLUMN "educationRequirements" TEXT,
  ADD COLUMN "experienceRequirements" TEXT,
  ADD COLUMN "skills" TEXT,
  ADD COLUMN "positionCount" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "requiredDocuments" TEXT,
  ADD COLUMN "applicationInstructions" TEXT,
  ADD COLUMN "screeningQuestions" JSONB;

ALTER TABLE "applications"
  ADD COLUMN "screeningAnswers" JSONB;

ALTER TABLE "interviews"
  ADD COLUMN "interviewType" TEXT NOT NULL DEFAULT 'ONSITE',
  ADD COLUMN "outcome" TEXT;

CREATE TABLE "company_verification_documents" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "uploadedById" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "storedName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "company_verification_documents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "company_verification_documents_storedName_key"
  ON "company_verification_documents"("storedName");
CREATE INDEX "company_verification_documents_companyId_createdAt_idx"
  ON "company_verification_documents"("companyId", "createdAt");

ALTER TABLE "company_verification_documents"
  ADD CONSTRAINT "company_verification_documents_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "company_verification_documents"
  ADD CONSTRAINT "company_verification_documents_uploadedById_fkey"
  FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
