export interface CalculatorInputs {
  sqft: number;
  ratePerSqft: number;
  fixedMonthlyExtra: number;
  includeGst: boolean;
  yearlyReturnPct: number;
  taxRatePct: number;
  inflationPct: number;
  horizonYears: number;
}

export interface ProjectionPoint {
  year: number;
  monthlyExpense: number;
  annualExpense: number;
  simpleCorpusBalance: number;
  adjustedCorpusBalance: number;
  cumulativeMaintenance: number;
}

export interface ReturnScenario {
  label: string;
  instrument: string;
  ratePct: number;
  corpus: number;
  inflationProofCorpus: number | null;
  horizonCorpus: number;
  monthlyIncomeCheck: number;
}

export interface CalculatorResult {
  baseMonthly: number;
  gstApplicable: boolean;
  monthlyGst: number;
  monthlyMaintenance: number;
  annualMaintenance: number;
  effectiveReturnPct: number;
  /** Exact simple perpetual corpus: Annual Maintenance / Effective Return Rate */
  perpetualCorpus: number;
  /** Hidden maintenance corpus required per sq.ft. of area */
  corpusPerSqft: number;
  /** Inflation-proof perpetual corpus (Gordon growth model: A / (r - i)), null if r <= i */
  inflationProofCorpus: number | null;
  /** Corpus needed to cover maintenance for `horizonYears` with inflation */
  horizonCorpus: number;
  /** Year when the simple corpus runs out if inflation > 0, or null if it never depletes */
  simpleCorpusDepletionYear: number | null;
  /** Future monthly maintenance at Year 10 and at Horizon Year */
  monthlyIn10Years: number;
  monthlyAtHorizon: number;
  /** Total maintenance paid over the horizon */
  totalMaintenanceOverHorizon: number;
  projections: ProjectionPoint[];
  returnScenarios: ReturnScenario[];
}

export interface CommunityPreset {
  id: string;
  name: string;
  subtitle: string;
  sqft: number;
  ratePerSqft: number;
  fixedMonthlyExtra: number;
}

export const COMMUNITY_PRESETS: CommunityPreset[] = [
  {
    id: "2bhk",
    name: "2 BHK Compact",
    subtitle: "1,150 sq.ft. @ ₹4/sq.ft.",
    sqft: 1150,
    ratePerSqft: 4,
    fixedMonthlyExtra: 0,
  },
  {
    id: "3bhk",
    name: "3 BHK Standard",
    subtitle: "1,650 sq.ft. @ ₹5/sq.ft.",
    sqft: 1650,
    ratePerSqft: 5,
    fixedMonthlyExtra: 0,
  },
  {
    id: "luxury",
    name: "Luxury High-Rise",
    subtitle: "2,400 sq.ft. @ ₹6.5/sq.ft.",
    sqft: 2400,
    ratePerSqft: 6.5,
    fixedMonthlyExtra: 0,
  },
  {
    id: "villa",
    name: "Gated Villa",
    subtitle: "3,500 sq.ft. @ ₹5.5/sq.ft.",
    sqft: 3500,
    ratePerSqft: 5.5,
    fixedMonthlyExtra: 0,
  },
];

export const RETURN_BENCHMARKS = [
  { label: "Conservative", instrument: "Bank FD / Senior Savings", ratePct: 6.5 },
  { label: "Moderate Debt", instrument: "Arbitrage / Debt Funds", ratePct: 7.5 },
  { label: "Balanced SWP", instrument: "Conservative Hybrid", ratePct: 8.0 },
  { label: "Growth Hybrid", instrument: "Balanced Advantage / Equity", ratePct: 10.0 },
  { label: "Long-Term Equity", instrument: "Nifty 50 Index SWP", ratePct: 12.0 },
];

export const DEFAULT_INPUTS: CalculatorInputs = {
  sqft: 1500,
  ratePerSqft: 5,
  fixedMonthlyExtra: 0,
  includeGst: false,
  yearlyReturnPct: 8,
  taxRatePct: 0,
  inflationPct: 5,
  horizonYears: 25,
};

export function calculateCorpus(inputs: CalculatorInputs): CalculatorResult {
  const sqft = Math.max(0, Number.isFinite(inputs.sqft) ? inputs.sqft : 0);
  const ratePerSqft = Math.max(
    0,
    Number.isFinite(inputs.ratePerSqft) ? inputs.ratePerSqft : 0
  );
  const fixedMonthlyExtra = Math.max(
    0,
    Number.isFinite(inputs.fixedMonthlyExtra) ? inputs.fixedMonthlyExtra : 0
  );
  const yearlyReturnPct = Math.max(
    0.1,
    Number.isFinite(inputs.yearlyReturnPct) ? inputs.yearlyReturnPct : 8
  );
  const taxRatePct = Math.min(
    50,
    Math.max(0, Number.isFinite(inputs.taxRatePct) ? inputs.taxRatePct : 0)
  );
  const inflationPct = Math.max(
    0,
    Number.isFinite(inputs.inflationPct) ? inputs.inflationPct : 0
  );
  const horizonYears = Math.min(
    50,
    Math.max(5, Math.round(Number.isFinite(inputs.horizonYears) ? inputs.horizonYears : 25))
  );

  const baseMonthly = sqft * ratePerSqft + fixedMonthlyExtra;
  // In India, RWA monthly maintenance > Rs. 7,500 attracts 18% GST on the full amount
  const gstApplicable = inputs.includeGst && baseMonthly > 7500;
  const monthlyGst = gstApplicable ? baseMonthly * 0.18 : 0;
  const monthlyMaintenance = baseMonthly + monthlyGst;
  const annualMaintenance = monthlyMaintenance * 12;

  const effectiveReturnPct = Math.max(0.1, yearlyReturnPct * (1 - taxRatePct / 100));
  const r = effectiveReturnPct / 100;
  const i = inflationPct / 100;

  const perpetualCorpus = annualMaintenance / r;
  const corpusPerSqft = sqft > 0 ? perpetualCorpus / sqft : 0;

  // Growing perpetuity: C0*(1 + r) - A = C0*(1 + i) => C0 = A / (r - i)
  const inflationProofCorpus = r > i + 0.0005 ? annualMaintenance / (r - i) : null;

  // Present value of N-year growing annuity (end-of-year withdrawals A, A(1+i), ...)
  let horizonCorpus: number;
  if (Math.abs(r - i) < 1e-6) {
    horizonCorpus = (annualMaintenance * horizonYears) / (1 + r);
  } else {
    horizonCorpus =
      (annualMaintenance / (r - i)) * (1 - Math.pow((1 + i) / (1 + r), horizonYears));
  }

  // Year-by-year projection
  const projections: ProjectionPoint[] = [];
  let simpleBal = perpetualCorpus;
  let adjustedBal = inflationProofCorpus ?? horizonCorpus;
  let cumulative = 0;
  let simpleCorpusDepletionYear: number | null = null;

  projections.push({
    year: 0,
    monthlyExpense: monthlyMaintenance,
    annualExpense: annualMaintenance,
    simpleCorpusBalance: simpleBal,
    adjustedCorpusBalance: adjustedBal,
    cumulativeMaintenance: 0,
  });

  for (let yr = 1; yr <= horizonYears; yr++) {
    const annualExp = annualMaintenance * Math.pow(1 + i, yr - 1);
    const monthlyExp = annualExp / 12;
    cumulative += annualExp;

    if (simpleBal > 0) {
      simpleBal = simpleBal * (1 + r) - annualExp;
      if (simpleBal <= 0) {
        simpleBal = 0;
        if (simpleCorpusDepletionYear === null) {
          simpleCorpusDepletionYear = yr;
        }
      }
    }

    adjustedBal = Math.max(0, adjustedBal * (1 + r) - annualExp);

    projections.push({
      year: yr,
      monthlyExpense: monthlyExp,
      annualExpense: annualExp,
      simpleCorpusBalance: simpleBal,
      adjustedCorpusBalance: adjustedBal,
      cumulativeMaintenance: cumulative,
    });
  }

  const monthlyIn10Years = monthlyMaintenance * Math.pow(1 + i, 10);
  const monthlyAtHorizon = monthlyMaintenance * Math.pow(1 + i, horizonYears);

  const returnScenarios: ReturnScenario[] = RETURN_BENCHMARKS.map((b) => {
    const netRate = Math.max(0.1, b.ratePct * (1 - taxRatePct / 100));
    const nr = netRate / 100;
    const corpus = annualMaintenance / nr;
    const scenarioInflationProof =
      nr > i + 0.0005 ? annualMaintenance / (nr - i) : null;
    const scenarioHorizon =
      Math.abs(nr - i) < 1e-6
        ? (annualMaintenance * horizonYears) / (1 + nr)
        : (annualMaintenance / (nr - i)) *
          (1 - Math.pow((1 + i) / (1 + nr), horizonYears));
    return {
      ...b,
      corpus,
      inflationProofCorpus: scenarioInflationProof,
      horizonCorpus: scenarioHorizon,
      monthlyIncomeCheck: (corpus * nr) / 12,
    };
  });

  return {
    baseMonthly,
    gstApplicable,
    monthlyGst,
    monthlyMaintenance,
    annualMaintenance,
    effectiveReturnPct,
    perpetualCorpus,
    corpusPerSqft,
    inflationProofCorpus,
    horizonCorpus,
    simpleCorpusDepletionYear,
    monthlyIn10Years,
    monthlyAtHorizon,
    totalMaintenanceOverHorizon: cumulative,
    projections,
    returnScenarios,
  };
}

/** Exact Indian Rupee format, e.g., ₹11,25,000 */
export function formatINR(amount: number, decimals = 0): string {
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/** Compact Indian readable format, e.g., ₹11.25 Lakhs or ₹1.42 Cr */
export function formatINRCompact(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2)} Lakhs`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(abs)}`;
}
