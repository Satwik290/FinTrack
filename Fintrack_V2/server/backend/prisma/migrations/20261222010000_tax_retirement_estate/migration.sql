
-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "retirementAge" INTEGER;

-- CreateTable
CREATE TABLE "TaxProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "regime" TEXT,
    "grossAnnualIncome" DOUBLE PRECISION,
    "deductionsDeclared" JSONB,
    "presumptive" BOOLEAN NOT NULL DEFAULT false,
    "presumptiveRate" DOUBLE PRECISION,
    "financialYear" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaxProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetirementAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "balance" DOUBLE PRECISION NOT NULL,
    "monthlyContribution" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RetirementAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EstateItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "hasNominee" BOOLEAN NOT NULL DEFAULT false,
    "nomineeName" TEXT,
    "lastReviewed" TIMESTAMP(3),

    CONSTRAINT "EstateItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TaxProfile_userId_key" ON "TaxProfile"("userId");

-- CreateIndex
CREATE INDEX "RetirementAccount_userId_idx" ON "RetirementAccount"("userId");

-- CreateIndex
CREATE INDEX "EstateItem_userId_idx" ON "EstateItem"("userId");

-- AddForeignKey
ALTER TABLE "TaxProfile" ADD CONSTRAINT "TaxProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetirementAccount" ADD CONSTRAINT "RetirementAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstateItem" ADD CONSTRAINT "EstateItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

