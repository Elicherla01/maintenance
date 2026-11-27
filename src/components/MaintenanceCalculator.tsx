"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  IndianRupee,
  Info,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import {
  COMMUNITY_PRESETS,
  CalculatorInputs,
  DEFAULT_INPUTS,
  calculateCorpus,
  formatINR,
  formatINRCompact,
} from "@/lib/corpus";
import { CorpusProjectionChart } from "./CorpusProjectionChart";

const TAX_PRESETS = [
  { label: "0% (Pre-tax)", value: 0 },
  { label: "12.5% (LTCG)", value: 12.5 },
  { label: "20% Slab", value: 20 },
  { label: "30% Slab", value: 30 },
];

function parsePositiveParam(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function MaintenanceCalculator() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [inputs, setInputs] = useState<CalculatorInputs>(() => ({
    sqft: parsePositiveParam(searchParams.get("sqft"), DEFAULT_INPUTS.sqft),
    ratePerSqft: parsePositiveParam(
      searchParams.get("rate"),
      DEFAULT_INPUTS.ratePerSqft
    ),
    fixedMonthlyExtra: parsePositiveParam(
      searchParams.get("extra"),
      DEFAULT_INPUTS.fixedMonthlyExtra
    ),
    includeGst: searchParams.get("gst") === "1",
    yearlyReturnPct: Math.max(
      1,
      parsePositiveParam(
        searchParams.get("return"),
        DEFAULT_INPUTS.yearlyReturnPct
      )
    ),
    taxRatePct: parsePositiveParam(
      searchParams.get("tax"),
      DEFAULT_INPUTS.taxRatePct
    ),
    inflationPct: parsePositiveParam(
      searchParams.get("inflation"),
      DEFAULT_INPUTS.inflationPct
    ),
    horizonYears: Math.max(
      5,
      Math.min(
        50,
        parsePositiveParam(
          searchParams.get("years"),
          DEFAULT_INPUTS.horizonYears
        )
      )
    ),
  }));

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => calculateCorpus(inputs), [inputs]);

  // Sync key parameters to URL for easy sharing (debounced slightly)
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set("sqft", String(inputs.sqft));
      params.set("rate", String(inputs.ratePerSqft));
      params.set("return", String(inputs.yearlyReturnPct));
      if (inputs.fixedMonthlyExtra > 0) {
        params.set("extra", String(inputs.fixedMonthlyExtra));
      }
      if (inputs.includeGst) {
        params.set("gst", "1");
      }
      if (inputs.taxRatePct > 0) {
        params.set("tax", String(inputs.taxRatePct));
      }
      if (inputs.inflationPct !== DEFAULT_INPUTS.inflationPct) {
        params.set("inflation", String(inputs.inflationPct));
      }
      if (inputs.horizonYears !== DEFAULT_INPUTS.horizonYears) {
        params.set("years", String(inputs.horizonYears));
      }
      router.replace(`?${params.toString()}`, { scroll: false });
    }, 300);

    return () => clearTimeout(timer);
  }, [inputs, router]);

  const updateField = <K extends keyof CalculatorInputs>(
    key: K,
    value: CalculatorInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setInputs(DEFAULT_INPUTS);
  };

  const handleCopySummary = async () => {
    const lines = [
      `Gated Community Maintenance Corpus Summary`,
      `-----------------------------------------`,
      `Home Area: ${inputs.sqft.toLocaleString("en-IN")} sq.ft.`,
      `Maintenance Rate: ₹${inputs.ratePerSqft} / sq.ft. / month`,
      inputs.fixedMonthlyExtra > 0
        ? `Fixed Extras: ${formatINR(inputs.fixedMonthlyExtra)} / month`
        : null,
      result.gstApplicable
        ? `18% RWA GST Included: ${formatINR(result.monthlyGst)} / month`
        : null,
      `Total Monthly Maintenance: ${formatINR(result.monthlyMaintenance)}/mo (${formatINR(result.annualMaintenance)}/yr)`,
      `Expected Return: ${inputs.yearlyReturnPct}% p.a.${
        inputs.taxRatePct > 0
          ? ` (${result.effectiveReturnPct.toFixed(2)}% post-tax)`
          : ""
      }`,
      ``,
      `Required Personal Corpus (Perpetual): ${formatINR(result.perpetualCorpus)} (${formatINRCompact(result.perpetualCorpus)})`,
      `Hidden Maintenance Corpus per sq.ft.: ${formatINR(result.corpusPerSqft)} / sq.ft.`,
      inputs.inflationPct > 0
        ? `Inflation-Adjusted (${inputs.horizonYears} yrs @ ${inputs.inflationPct}% hike): ${formatINR(result.horizonCorpus)} (${formatINRCompact(result.horizonCorpus)})`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f6]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                Maintenance Corpus Planner
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Gated community monthly maintenance to perpetual corpus calculator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Summary
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Quick Community Presets */}
        <section className="mb-6">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick Community Presets
            </span>
            <span className="text-xs text-slate-400">
              Click any home size to pre-fill
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {COMMUNITY_PRESETS.map((preset) => {
              const isSelected =
                inputs.sqft === preset.sqft &&
                inputs.ratePerSqft === preset.ratePerSqft;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setInputs((prev) => ({
                      ...prev,
                      sqft: preset.sqft,
                      ratePerSqft: preset.ratePerSqft,
                      fixedMonthlyExtra: preset.fixedMonthlyExtra,
                    }))
                  }
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                    isSelected
                      ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600/20"
                      : "border-slate-200/90 bg-white hover:border-emerald-300 hover:bg-emerald-50/30"
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">
                    {preset.name}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {preset.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main 12-Column Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Inputs Panel */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <Calculator className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Property & Return Details
                </h2>
              </div>

              <div className="space-y-6">
                {/* Sqft Area Input */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor="sqft-input"
                      className="text-sm font-medium text-slate-700"
                    >
                      Built-up / Super Area
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="sqft-input"
                        type="number"
                        min={100}
                        max={50000}
                        step={50}
                        value={inputs.sqft || ""}
                        onChange={(e) =>
                          updateField("sqft", Math.max(0, Number(e.target.value)))
                        }
                        className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 pr-11 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      />
                      <span className="pointer-events-none absolute right-2.5 text-xs text-slate-400">
                        sq.ft.
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={400}
                    max={6000}
                    step={50}
                    value={Math.min(6000, Math.max(400, inputs.sqft))}
                    onChange={(e) => updateField("sqft", Number(e.target.value))}
                    className="w-full"
                    aria-label="Built-up area slider"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
                    <span>400 sq.ft.</span>
                    <span>3,000 sq.ft.</span>
                    <span>6,000 sq.ft.</span>
                  </div>
                </div>

                {/* Maintenance Rate per Sqft */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor="rate-input"
                      className="text-sm font-medium text-slate-700"
                    >
                      Maintenance per sq.ft.
                    </label>
                    <div className="relative flex items-center">
                      <span className="pointer-events-none absolute left-2.5 text-xs font-medium text-slate-400">
                        ₹
                      </span>
                      <input
                        id="rate-input"
                        type="number"
                        min={0.5}
                        max={50}
                        step={0.25}
                        value={inputs.ratePerSqft || ""}
                        onChange={(e) =>
                          updateField(
                            "ratePerSqft",
                            Math.max(0, Number(e.target.value))
                          )
                        }
                        className="w-28 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-6 pr-8 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      />
                      <span className="pointer-events-none absolute right-2.5 text-xs text-slate-400">
                        /mo
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={0.25}
                    value={Math.min(15, Math.max(1, inputs.ratePerSqft))}
                    onChange={(e) =>
                      updateField("ratePerSqft", Number(e.target.value))
                    }
                    className="w-full"
                    aria-label="Maintenance per square foot slider"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
                    <span>₹1</span>
                    <span>₹5 (Typical)</span>
                    <span>₹15</span>
                  </div>
                </div>

                {/* Expected Yearly Return */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor="return-input"
                      className="text-sm font-medium text-slate-700"
                    >
                      Expected Yearly Return
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="return-input"
                        type="number"
                        min={1}
                        max={25}
                        step={0.25}
                        value={inputs.yearlyReturnPct || ""}
                        onChange={(e) =>
                          updateField(
                            "yearlyReturnPct",
                            Math.max(0.5, Number(e.target.value))
                          )
                        }
                        className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 pr-8 text-right font-mono text-sm font-semibold text-emerald-700 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      />
                      <span className="pointer-events-none absolute right-2.5 text-xs font-medium text-slate-400">
                        %
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={15}
                    step={0.25}
                    value={Math.min(15, Math.max(4, inputs.yearlyReturnPct))}
                    onChange={(e) =>
                      updateField("yearlyReturnPct", Number(e.target.value))
                    }
                    className="w-full"
                    aria-label="Expected yearly return slider"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
                    <span>4%</span>
                    <span>8% p.a.</span>
                    <span>15%</span>
                  </div>
                </div>
              </div>

              {/* Instant Monthly Expense Summary Pill */}
              <div className="mt-6 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
                <div className="flex items-center justify-between text-xs text-emerald-900/80">
                  <span>Calculated Monthly Maintenance</span>
                  <span className="font-mono text-base font-bold text-emerald-900 tabular-nums">
                    {formatINR(result.monthlyMaintenance)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-800/70">
                  <span>
                    {inputs.sqft.toLocaleString("en-IN")} sq.ft. × ₹
                    {inputs.ratePerSqft}
                    {inputs.fixedMonthlyExtra > 0
                      ? ` + ${formatINR(inputs.fixedMonthlyExtra)}`
                      : ""}
                    {result.gstApplicable ? " + 18% GST" : ""}
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatINR(result.annualMaintenance)} / year
                  </span>
                </div>
              </div>
            </div>

            {/* Real-World Adjustments Accordion */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                  <div>
                    <span className="text-sm font-semibold text-slate-900">
                      Real-World Adjustments
                    </span>
                    <p className="text-xs text-slate-500">
                      GST (18%), tax on returns, inflation hike & extras
                    </p>
                  </div>
                </div>
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showAdvanced && (
                <div className="space-y-5 border-t border-slate-100 px-5 py-5">
                  {/* Fixed Extras */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="extra-input"
                        className="text-xs font-medium text-slate-700"
                      >
                        Fixed Monthly Extras (Water / Sinking Fund)
                      </label>
                      <div className="relative flex items-center">
                        <span className="pointer-events-none absolute left-2.5 text-xs text-slate-400">
                          ₹
                        </span>
                        <input
                          id="extra-input"
                          type="number"
                          min={0}
                          max={50000}
                          step={250}
                          value={inputs.fixedMonthlyExtra || ""}
                          onChange={(e) =>
                            updateField(
                              "fixedMonthlyExtra",
                              Math.max(0, Number(e.target.value))
                            )
                          }
                          placeholder="0"
                          className="w-24 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-6 pr-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 18% RWA GST Toggle */}
                  <div className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">
                        Include 18% RWA GST
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        In India, society maintenance exceeding ₹7,500/month
                        attracts 18% GST on the full bill.
                        {inputs.includeGst && !result.gstApplicable && (
                          <span className="ml-1 font-medium text-emerald-700">
                            (Currently ≤ ₹7,500, so ₹0 GST applies.)
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={inputs.includeGst}
                      onClick={() => updateField("includeGst", !inputs.includeGst)}
                      className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        inputs.includeGst ? "bg-emerald-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                          inputs.includeGst ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Tax on Returns */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">
                        Tax on Investment Returns
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                        Effective: {result.effectiveReturnPct.toFixed(2)}% p.a.
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {TAX_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => updateField("taxRatePct", preset.value)}
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                            inputs.taxRatePct === preset.value
                              ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Inflation / Maintenance Hike */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="inflation-slider"
                        className="text-xs font-medium text-slate-700"
                      >
                        Annual Maintenance Escalation (Inflation)
                      </label>
                      <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                        {inputs.inflationPct}% / yr
                      </span>
                    </div>
                    <input
                      id="inflation-slider"
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={inputs.inflationPct}
                      onChange={(e) =>
                        updateField("inflationPct", Number(e.target.value))
                      }
                      className="w-full"
                    />
                    <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                      <span>0% (Flat)</span>
                      <span>5% (Typical RWA hike)</span>
                      <span>10%</span>
                    </div>
                  </div>

                  {/* Horizon Years */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="horizon-slider"
                        className="text-xs font-medium text-slate-700"
                      >
                        Projection Horizon
                      </label>
                      <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                        {inputs.horizonYears} Years
                      </span>
                    </div>
                    <input
                      id="horizon-slider"
                      type="range"
                      min={10}
                      max={40}
                      step={5}
                      value={inputs.horizonYears}
                      onChange={(e) =>
                        updateField("horizonYears", Number(e.target.value))
                      }
                      className="w-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Results Dashboard */}
          <div className="space-y-5 lg:col-span-7">
            {/* Hero Result Card */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#047857] p-6 text-white shadow-md sm:p-7">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-400/15 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-teal-300/10 blur-2xl" />

              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-50">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Required Personal Corpus
                  </span>
                  <span className="font-mono text-xs text-emerald-100/90">
                    @ {result.effectiveReturnPct.toFixed(
                      result.effectiveReturnPct % 1 === 0 ? 0 : 2
                    )}
                    % {inputs.taxRatePct > 0 ? "post-tax " : ""}yearly return
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <div className="font-mono text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
                    {formatINR(result.perpetualCorpus)}
                  </div>
                  <span className="rounded-lg bg-emerald-950/40 px-2.5 py-1 font-mono text-sm font-semibold text-emerald-200 tabular-nums">
                    {formatINRCompact(result.perpetualCorpus)}
                  </span>
                </div>

                <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/90">
                  Investing{" "}
                  <strong className="font-semibold text-white">
                    {formatINRCompact(result.perpetualCorpus)}
                  </strong>{" "}
                  at{" "}
                  <strong className="font-semibold text-white">
                    {result.effectiveReturnPct.toFixed(
                      result.effectiveReturnPct % 1 === 0 ? 0 : 2
                    )}
                    % p.a.
                  </strong>{" "}
                  yields{" "}
                  <strong className="font-semibold text-white">
                    {formatINR(result.monthlyMaintenance)}/month
                  </strong>{" "}
                  ({formatINR(result.annualMaintenance)}/year) in perpetuity,
                  paying your community maintenance without depleting your
                  principal.
                </p>

                {/* 3 KPI Strip */}
                <div className="mt-6 grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:grid-cols-3">
                  <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
                    <div className="text-[11px] text-emerald-100/80">
                      Monthly Maintenance
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                      {formatINR(result.monthlyMaintenance)}
                    </div>
                    <div className="text-[11px] text-emerald-200/80">
                      {result.gstApplicable
                        ? `Incl. ${formatINR(result.monthlyGst)} GST`
                        : `₹${inputs.ratePerSqft}/sq.ft.`}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
                    <div className="text-[11px] text-emerald-100/80">
                      Annual Outflow
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                      {formatINR(result.annualMaintenance)}
                    </div>
                    <div className="text-[11px] text-emerald-200/80">
                      12 months total
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
                    <div className="text-[11px] text-emerald-100/80">
                      Hidden Cost / sq.ft.
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-bold text-amber-200 tabular-nums">
                      {formatINR(result.corpusPerSqft)}
                    </div>
                    <div className="text-[11px] text-emerald-200/80">
                      Corpus locked per sq.ft.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Transparent Formula Breakdown */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Info className="h-3.5 w-3.5 text-emerald-700" />
                Formula Breakdown
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-sm">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-800">
                  {inputs.sqft.toLocaleString("en-IN")} sq.ft. × ₹
                  {inputs.ratePerSqft}
                  {inputs.fixedMonthlyExtra > 0
                    ? ` + ${formatINR(inputs.fixedMonthlyExtra)}`
                    : ""}
                  {result.gstApplicable ? " + 18% GST" : ""}
                </span>
                <span className="text-slate-400">=</span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-900">
                  {formatINR(result.monthlyMaintenance)}/mo
                </span>
                <span className="text-slate-400">× 12 =</span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-900">
                  {formatINR(result.annualMaintenance)}/yr
                </span>
                <span className="text-slate-400">
                  ÷ {result.effectiveReturnPct.toFixed(
                    result.effectiveReturnPct % 1 === 0 ? 0 : 2
                  )}
                  % =
                </span>
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1.5 font-bold text-emerald-900">
                  {formatINR(result.perpetualCorpus)}
                </span>
              </div>
            </div>

            {/* Inflation Reality Check */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-amber-600" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    What If Maintenance Rises {inputs.inflationPct}% Every Year?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(true)}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Adjust inflation ({inputs.inflationPct}%)
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    {inputs.horizonYears}-Year Inflation-Adjusted Corpus
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatINRCompact(result.horizonCorpus)}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatINR(result.horizonCorpus)}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                  <div className="text-[11px] font-medium text-emerald-800">
                    Forever Inflation-Proof Corpus
                  </div>
                  {result.inflationProofCorpus !== null ? (
                    <>
                      <div className="mt-1 font-mono text-lg font-bold text-emerald-900 tabular-nums">
                        {formatINRCompact(result.inflationProofCorpus)}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-emerald-700/80 tabular-nums">
                        {formatINR(result.inflationProofCorpus)}
                      </div>
                    </>
                  ) : (
                    <div className="mt-1 text-xs font-medium text-rose-700">
                      Return ({result.effectiveReturnPct.toFixed(1)}%) ≤
                      Escalation ({inputs.inflationPct}%) — use{" "}
                      {inputs.horizonYears}-yr corpus instead.
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    Projected Monthly Bill
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatINR(result.monthlyIn10Years)}
                    <span className="ml-1 text-[11px] font-normal text-slate-500">
                      in 10 yrs
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatINR(result.monthlyAtHorizon)} in {inputs.horizonYears}{" "}
                    yrs
                  </div>
                </div>
              </div>

              {result.simpleCorpusDepletionYear !== null &&
                inputs.inflationPct > 0 && (
                  <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      With {inputs.inflationPct}% yearly RWA maintenance hikes,
                      the base corpus of{" "}
                      <strong className="font-mono">
                        {formatINRCompact(result.perpetualCorpus)}
                      </strong>{" "}
                      would run out in{" "}
                      <strong>Year {result.simpleCorpusDepletionYear}</strong>.
                      Consider building toward the inflation-adjusted corpus
                      above.
                    </span>
                  </div>
                )}
            </div>

            {/* Projection Chart */}
            <CorpusProjectionChart
              projections={result.projections}
              inflationPct={inputs.inflationPct}
              hasInflationProof={result.inflationProofCorpus !== null}
              depletionYear={result.simpleCorpusDepletionYear}
            />

            {/* Return Rate Comparison Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Compare Across Investment Options
                  </h3>
                </div>
                <span className="text-xs text-slate-400">
                  Click a row to apply return rate
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="pb-2.5 font-medium">Strategy</th>
                      <th className="pb-2.5 text-right font-medium">Return</th>
                      <th className="pb-2.5 text-right font-medium">
                        Required Corpus
                      </th>
                      <th className="hidden pb-2.5 text-right font-medium sm:table-cell">
                        Exact Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.returnScenarios.map((scenario) => {
                      const isActive =
                        Math.abs(inputs.yearlyReturnPct - scenario.ratePct) <
                        0.05;
                      return (
                        <tr
                          key={scenario.label}
                          onClick={() =>
                            updateField("yearlyReturnPct", scenario.ratePct)
                          }
                          className={`cursor-pointer transition ${
                            isActive
                              ? "bg-emerald-50/80 font-medium text-emerald-950"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="py-2.5 pr-2">
                            <div className="font-semibold text-slate-900">
                              {scenario.label}
                              {isActive && (
                                <span className="ml-2 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                  Selected
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {scenario.instrument}
                            </div>
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                            {scenario.ratePct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {formatINRCompact(scenario.corpus)}
                          </td>
                          <td className="hidden py-2.5 text-right font-mono text-slate-500 tabular-nums sm:table-cell">
                            {formatINR(scenario.corpus)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-8 border-t border-slate-200/80 bg-white/60 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>
            Formula: Perpetual Corpus = (Area × Monthly Rate × 12) ÷ Annual
            Return Rate.
          </p>
          <p>For personal financial planning estimates only.</p>
        </div>
      </footer>
    </div>
  );
}
