-- Totals above 2,147,483,647 cents did not fit in INTEGER.
-- Existing rows left out stocks and funds, so they start as false.
ALTER TABLE "NetWorthSnapshot"
  ALTER COLUMN "totalAssetsInCents" TYPE BIGINT,
  ALTER COLUMN "totalLiabsInCents" TYPE BIGINT,
  ALTER COLUMN "netWorthInCents" TYPE BIGINT,
  ADD COLUMN "includesInvestments" BOOLEAN NOT NULL DEFAULT false;
