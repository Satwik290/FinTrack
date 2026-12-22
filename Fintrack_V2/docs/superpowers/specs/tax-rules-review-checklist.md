# Tax rules review checklist: India FY 2026-27

File: `server/backend/src/modules/health/rules/tax/IN-FY2026-27.ts` (currently `reviewed: false`).

Set `reviewed: true` only after every row is signed. Until then the Tax, retirement and estate pillar shows "Tax checks are being reviewed" and no tax number.

Status: only the new-regime slabs, 87A rebate, standard deduction and surcharge were seen on incometax.gov.in (AY 2026-27 pages). Everything else is a best-known value with no official source attached yet. The `retirement.*` rows are product assumptions, not tax law: Team Evatril decides them.

| Path | Value | Official source URL | CA initials and date |
|---|---|---|---|
| `region` | IN | UNVERIFIED - attach official URL | ____ |
| `fy` | 2026-27 | UNVERIFIED - attach official URL | ____ |
| `validFrom` | 2026-04-01 | UNVERIFIED - attach official URL | ____ |
| `validTo` | 2027-03-31 | UNVERIFIED - attach official URL | ____ |
| `reviewed` | false | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.0.upTo` | 400000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.0.rate` | 0 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.1.upTo` | 800000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.1.rate` | 0.05 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.2.upTo` | 1200000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.2.rate` | 0.1 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.3.upTo` | 1600000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.3.rate` | 0.15 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.4.upTo` | 2000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.4.rate` | 0.2 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.5.upTo` | 2400000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.5.rate` | 0.25 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.6.upTo` | null | UNVERIFIED - attach official URL | ____ |
| `regimes.new.slabs.6.rate` | 0.3 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.standardDeduction` | 75000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.rebate.incomeUpTo` | 1200000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.rebate.maxRebate` | 60000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.surcharge.0.above` | 5000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.surcharge.0.rate` | 0.1 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.surcharge.1.above` | 10000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.surcharge.1.rate` | 0.15 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.surcharge.2.above` | 20000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.surcharge.2.rate` | 0.25 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.cess` | 0.04 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.0.upTo` | 250000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.0.rate` | 0 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.1.upTo` | 500000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.1.rate` | 0.05 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.2.upTo` | 1000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.2.rate` | 0.2 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.3.upTo` | null | UNVERIFIED - attach official URL | ____ |
| `regimes.old.slabs.3.rate` | 0.3 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.standardDeduction` | 50000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.rebate.incomeUpTo` | 500000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.rebate.maxRebate` | 12500 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.0.above` | 5000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.0.rate` | 0.1 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.1.above` | 10000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.1.rate` | 0.15 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.2.above` | 20000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.2.rate` | 0.25 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.3.above` | 50000000 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.surcharge.3.rate` | 0.37 | UNVERIFIED - attach official URL | ____ |
| `regimes.old.cess` | 0.04 | UNVERIFIED - attach official URL | ____ |
| `deductions.0.section` | 80C | UNVERIFIED - attach official URL | ____ |
| `deductions.0.label` | PF, PPF, ELSS, life insurance, tuition | UNVERIFIED - attach official URL | ____ |
| `deductions.0.limit` | 150000 | UNVERIFIED - attach official URL | ____ |
| `deductions.0.regimes.0` | old | UNVERIFIED - attach official URL | ____ |
| `deductions.1.section` | 80D | UNVERIFIED - attach official URL | ____ |
| `deductions.1.label` | Health insurance premium (self and family) | UNVERIFIED - attach official URL | ____ |
| `deductions.1.limit` | 25000 | UNVERIFIED - attach official URL | ____ |
| `deductions.1.regimes.0` | old | UNVERIFIED - attach official URL | ____ |
| `deductions.2.section` | 80CCD(1B) | UNVERIFIED - attach official URL | ____ |
| `deductions.2.label` | Extra NPS contribution | UNVERIFIED - attach official URL | ____ |
| `deductions.2.limit` | 50000 | UNVERIFIED - attach official URL | ____ |
| `deductions.2.regimes.0` | old | UNVERIFIED - attach official URL | ____ |
| `deductions.3.section` | 24(b) | UNVERIFIED - attach official URL | ____ |
| `deductions.3.label` | Home loan interest (self-occupied) | UNVERIFIED - attach official URL | ____ |
| `deductions.3.limit` | 200000 | UNVERIFIED - attach official URL | ____ |
| `deductions.3.regimes.0` | old | UNVERIFIED - attach official URL | ____ |
| `capitalGains.listedEquity.longTermAfterDays` | 365 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.listedEquity.shortRate` | 0.2 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.listedEquity.longRate` | 0.125 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.listedEquity.annualExemption` | 125000 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.equityFund.longTermAfterDays` | 365 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.equityFund.shortRate` | 0.2 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.equityFund.longRate` | 0.125 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.equityFund.annualExemption` | 125000 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.debtFund.longTermAfterDays` | 730 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.debtFund.shortRate` | 0.3 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.debtFund.longRate` | 0.125 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.debtFund.annualExemption` | 0 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.other.longTermAfterDays` | 730 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.other.shortRate` | 0.3 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.other.longRate` | 0.125 | UNVERIFIED - attach official URL | ____ |
| `capitalGains.other.annualExemption` | 0 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.0.due` | 06-15 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.0.cumulativePct` | 15 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.1.due` | 09-15 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.1.cumulativePct` | 45 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.2.due` | 12-15 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.2.cumulativePct` | 75 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.3.due` | 03-15 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.schedule.3.cumulativePct` | 100 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.presumptiveSchedule.0.due` | 03-15 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.presumptiveSchedule.0.cumulativePct` | 100 | UNVERIFIED - attach official URL | ____ |
| `advanceTax.minimumLiability` | 10000 | UNVERIFIED - attach official URL | ____ |
| `depreciation.computer` | 0.4 | UNVERIFIED - attach official URL | ____ |
| `depreciation.vehicle` | 0.15 | UNVERIFIED - attach official URL | ____ |
| `depreciation.furniture` | 0.1 | UNVERIFIED - attach official URL | ____ |
| `depreciation.software` | 0.4 | UNVERIFIED - attach official URL | ____ |
| `retirement.defaultAge` | 60 | UNVERIFIED - attach official URL | ____ |
| `retirement.inflation` | 0.06 | UNVERIFIED - attach official URL | ____ |
| `retirement.returnRate` | 0.1 | UNVERIFIED - attach official URL | ____ |
| `retirement.corpusMultiple` | 25 | UNVERIFIED - attach official URL | ____ |
| `estate.items.0.kind` | will | UNVERIFIED - attach official URL | ____ |
| `estate.items.0.label` | Will | UNVERIFIED - attach official URL | ____ |
| `estate.items.1.kind` | bank | UNVERIFIED - attach official URL | ____ |
| `estate.items.1.label` | Bank account | UNVERIFIED - attach official URL | ____ |
| `estate.items.2.kind` | mutual-fund | UNVERIFIED - attach official URL | ____ |
| `estate.items.2.label` | Mutual fund folio | UNVERIFIED - attach official URL | ____ |
| `estate.items.3.kind` | demat | UNVERIFIED - attach official URL | ____ |
| `estate.items.3.label` | Demat account | UNVERIFIED - attach official URL | ____ |
| `estate.items.4.kind` | insurance | UNVERIFIED - attach official URL | ____ |
| `estate.items.4.label` | Insurance policy | UNVERIFIED - attach official URL | ____ |
| `estate.items.5.kind` | epf | UNVERIFIED - attach official URL | ____ |
| `estate.items.5.label` | EPF / PPF / NPS | UNVERIFIED - attach official URL | ____ |
| `estate.reviewMonths` | 24 | UNVERIFIED - attach official URL | ____ |
| `estate.nomineeMinBalance` | 0 | UNVERIFIED - attach official URL | ____ |
| `regimes.new.rebate.marginalRelief` | true | UNVERIFIED - attach official URL | ____ |
