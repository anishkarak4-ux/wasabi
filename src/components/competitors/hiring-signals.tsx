import { Card } from "@/components/ui/card";

export function HiringSignals({ signals }: { signals: string[] }) {
  return (
    <Card className="p-6">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Hiring signals</p>
      <h3 className="mt-2 text-xl font-semibold">Talent movement</h3>
      <div className="mt-5 space-y-3">
        {signals.length > 0 ? (
          signals.map((signal, index) => (
            <div key={`${signal}-${index}`} className="rounded-2xl border border-white/6 bg-card/[0.03] p-4 text-sm text-slate-300">
              {signal}
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-400">No hiring signals detected yet.</p>
        )}
      </div>
    </Card>
  );
}
