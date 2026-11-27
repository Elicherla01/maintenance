"use client";

import React, { useMemo, useState } from "react";
import { ProjectionPoint, formatINR, formatINRCompact } from "@/lib/corpus";

interface CorpusProjectionChartProps {
  projections: ProjectionPoint[];
  inflationPct: number;
  hasInflationProof: boolean;
  depletionYear: number | null;
}

export function CorpusProjectionChart({
  projections,
  inflationPct,
  hasInflationProof,
  depletionYear,
}: CorpusProjectionChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 250;
  const pad = { top: 20, right: 20, bottom: 34, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxVal, yTicks, xTicks, simplePath, adjustedPath, adjustedAreaPath } =
    useMemo(() => {
      const vals = projections.flatMap((p) => [
        p.simpleCorpusBalance,
        p.adjustedCorpusBalance,
      ]);
      const rawMax = Math.max(...vals, 100000);
      const maxV = rawMax * 1.1;

      const xFor = (idx: number) =>
        pad.left +
        (projections.length > 1 ? (idx / (projections.length - 1)) * plotW : 0);
      const yFor = (val: number) =>
        pad.top + plotH - Math.min(1, Math.max(0, val / maxV)) * plotH;

      const sPts = projections.map(
        (p, idx) => `${idx === 0 ? "M" : "L"} ${xFor(idx).toFixed(1)} ${yFor(p.simpleCorpusBalance).toFixed(1)}`
      );
      const aPts = projections.map(
        (p, idx) => `${idx === 0 ? "M" : "L"} ${xFor(idx).toFixed(1)} ${yFor(p.adjustedCorpusBalance).toFixed(1)}`
      );

      const lastX = xFor(projections.length - 1).toFixed(1);
      const firstX = xFor(0).toFixed(1);
      const baseY = (pad.top + plotH).toFixed(1);
      const area = `${aPts.join(" ")} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;

      const yT = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
        value: maxV * f,
        y: yFor(maxV * f),
      }));

      const totalYears = projections.length - 1;
      const step = totalYears <= 15 ? 3 : totalYears <= 30 ? 5 : 10;
      const xT: { year: number; x: number }[] = [];
      for (let yr = 0; yr <= totalYears; yr += step) {
        xT.push({ year: yr, x: xFor(yr) });
      }
      if (xT[xT.length - 1]?.year !== totalYears) {
        xT.push({ year: totalYears, x: xFor(totalYears) });
      }

      return {
        maxVal: maxV,
        yTicks: yT,
        xTicks: xT,
        simplePath: sPts.join(" "),
        adjustedPath: aPts.join(" "),
        adjustedAreaPath: area,
      };
    }, [projections, pad.left, pad.top, plotH, plotW]);

  const activeIdx = hoveredIdx ?? projections.length - 1;
  const activePoint = projections[activeIdx] ?? projections[0];

  const getX = (idx: number) =>
    pad.left +
    (projections.length > 1 ? (idx / (projections.length - 1)) * plotW : 0);
  const getY = (val: number) =>
    pad.top + plotH - Math.min(1, Math.max(0, val / maxVal)) * plotH;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Corpus Longevity Over {projections.length - 1} Years
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {inflationPct > 0
              ? `Simulating ${inflationPct}% annual maintenance hikes against your investment returns.`
              : "With 0% maintenance escalation, your base corpus stays intact forever."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            {hasInflationProof
              ? "Inflation-Proof Corpus"
              : `${projections.length - 1}-Yr Adjusted Corpus`}
          </span>
          {inflationPct > 0 && (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Base Corpus Only
            </span>
          )}
        </div>
      </div>

      {/* Interactive readout strip */}
      {activePoint && (
        <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
          <div>
            <span className="text-slate-500">Year {activePoint.year}</span>
            <p className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(activePoint.monthlyExpense)}/mo
            </p>
          </div>
          <div>
            <span className="text-slate-500">
              {hasInflationProof ? "Adjusted Balance" : "Horizon Balance"}
            </span>
            <p className="font-mono font-semibold text-emerald-700 tabular-nums">
              {formatINRCompact(activePoint.adjustedCorpusBalance)}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Base Corpus Balance</span>
            <p
              className={`font-mono font-semibold tabular-nums ${
                activePoint.simpleCorpusBalance <= 0
                  ? "text-rose-600"
                  : "text-amber-700"
              }`}
            >
              {activePoint.simpleCorpusBalance <= 0
                ? "Depleted (₹0)"
                : formatINRCompact(activePoint.simpleCorpusBalance)}
            </p>
          </div>
        </div>
      )}

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none"
          onMouseLeave={() => setHoveredIdx(null)}
          role="img"
          aria-label="Corpus longevity chart over time"
        >
          <defs>
            <linearGradient id="emeraldFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={tick.y}
                y2={tick.y}
                stroke="#e2e8f0"
                strokeDasharray={idx === 0 ? undefined : "3 4"}
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {formatINRCompact(tick.value)}
              </text>
            </g>
          ))}

          {/* X Axis Labels */}
          {xTicks.map((tick) => (
            <text
              key={tick.year}
              x={tick.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[10px]"
            >
              Yr {tick.year}
            </text>
          ))}

          {/* Adjusted corpus area & line */}
          <path d={adjustedAreaPath} fill="url(#emeraldFill)" />
          <path
            d={adjustedPath}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Base corpus line when inflation > 0 */}
          {inflationPct > 0 && (
            <path
              d={simplePath}
              fill="none"
              stroke="#d97706"
              strokeWidth="2"
              strokeDasharray="5 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Depletion marker */}
          {depletionYear !== null &&
            depletionYear < projections.length &&
            inflationPct > 0 && (
              <g>
                <circle
                  cx={getX(depletionYear)}
                  cy={getY(0)}
                  r="4.5"
                  fill="#e11d48"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
            )}

          {/* Active hover crosshair */}
          {activePoint && (
            <g>
              <line
                x1={getX(activeIdx)}
                x2={getX(activeIdx)}
                y1={pad.top}
                y2={pad.top + plotH}
                stroke="#94a3b8"
                strokeDasharray="2 3"
                strokeWidth="1"
              />
              <circle
                cx={getX(activeIdx)}
                cy={getY(activePoint.adjustedCorpusBalance)}
                r="4.5"
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="2"
              />
              {inflationPct > 0 && (
                <circle
                  cx={getX(activeIdx)}
                  cy={getY(activePoint.simpleCorpusBalance)}
                  r="4"
                  fill="#d97706"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              )}
            </g>
          )}

          {/* Invisible hover columns */}
          {projections.map((p, idx) => {
            const colW = plotW / Math.max(1, projections.length - 1);
            return (
              <rect
                key={p.year}
                x={Math.max(pad.left, getX(idx) - colW / 2)}
                y={pad.top}
                width={colW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIdx(idx)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
