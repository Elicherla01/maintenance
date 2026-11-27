import { Suspense } from "react";
import { MaintenanceCalculator } from "@/components/MaintenanceCalculator";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f6f8f6] text-sm text-slate-500">
          Loading Maintenance Corpus Planner...
        </div>
      }
    >
      <MaintenanceCalculator />
    </Suspense>
  );
}
