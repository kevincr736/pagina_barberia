import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const DAYS = ["D", "L", "M", "M", "J", "V", "S"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function DateCalendar({ value, min, onChange }: { value: string; min: string; onChange: (v: string) => void }) {
  const [view, setView] = useState(() => { const d = new Date(`${value}T12:00:00`); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const start = new Date(view); start.setDate(1 - view.getDay());
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const minMonth = new Date(`${min}T12:00:00`);
  const canPrev = view.getFullYear() * 12 + view.getMonth() > minMonth.getFullYear() * 12 + minMonth.getMonth();
  const label = view.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
  return (
    <div className="w-full sm:w-[25rem] border border-border bg-background p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl">Selecciona fecha</h3>
        <div className="flex gap-1">
          <button type="button" aria-label="Mes anterior" disabled={!canPrev} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="p-1 hover:text-primary disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label="Mes siguiente" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="p-1 hover:text-primary"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      <p className="mt-6 text-center text-sm font-semibold uppercase tracking-[0.3em] text-primary">{label}</p>
      <div className="mt-6 grid grid-cols-7 gap-y-2 text-center">
        {DAYS.map((d, i) => <span key={i} className="pb-3 text-xs font-semibold text-muted-foreground">{d}</span>)}
        {cells.map((d) => {
          const v = iso(d);
          const inMonth = d.getMonth() === view.getMonth();
          const enabled = inMonth && v >= min;
          const selected = v === value;
          return (
            <button type="button" key={v} disabled={!enabled} onClick={() => onChange(v)}
              className={cn("mx-auto grid h-11 w-11 place-items-center rounded-full text-sm transition-colors",
                enabled ? "border border-border text-foreground hover:border-primary" : "text-muted-foreground/30",
                selected && "border-primary bg-gold font-bold text-primary-foreground")}>
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
