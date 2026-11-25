import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { Check, CheckCircle2, Clock, Scissors } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { availableSlots, BUSINESS, cop, depositAmount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DateCalendar } from "@/components/date-calendar";

export const Route = createFileRoute("/reservar")({
  head: () => ({ meta: [
    { title: "Reservar turno — BarberSosa" },
    { name: "description", content: "Elige servicios, barbero y hora. Reserva tu turno en línea en segundos." },
    { property: "og:title", content: "Reservar turno — BarberSosa" },
    { property: "og:description", content: "Reserva tu turno en línea en segundos." },
  ] }),
  component: Reservar,
});

function todayBogota() {
  return new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
}

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("border border-border bg-card p-5", className)}>
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Reservar() {
  const [cat, setCat] = useState<"hombre" | "mujer">("hombre");
  const [selected, setSelected] = useState<string[]>([]);
  const [barberId, setBarberId] = useState<string>();
  const [day, setDay] = useState<string>();
  const [time, setTime] = useState<string>();
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [pay, setPay] = useState<"none" | "deposit" | "full">("none");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const services = useQuery({ queryKey: ["services"], queryFn: async () => (await supabase.from("services").select("*").eq("active", true).order("price")).data ?? [] });
  const barbers = useQuery({ queryKey: ["barbers"], queryFn: async () => (await supabase.from("barbers").select("*").eq("active", true).order("name")).data ?? [] });
  const busy = useQuery({
    queryKey: ["busy", barberId, day],
    enabled: !!barberId && !!day,
    queryFn: async () => (await supabase.rpc("busy_slots", { _barber: barberId!, _day: day! })).data ?? [],
  });
  const chosen = (services.data ?? []).filter((s) => selected.includes(s.id));
  const duration = chosen.reduce((a, s) => a + s.duration_min, 0);
  const price = chosen.reduce((a, s) => a + Number(s.price), 0);
  const slots = useMemo(() => (duration && day && busy.data ? availableSlots(day, duration, busy.data) : []), [duration, busy.data, day]);
  const toPay = pay === "full" ? price : pay === "deposit" ? depositAmount(price) : 0;

  const toggle = (id: string) => { setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); setTime(undefined); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected.length) return void toast.error("Elige al menos un servicio");
    if (!barberId) return void toast.error("Elige tu barbero");
    if (!day || !time) return void toast.error("Elige fecha y hora");
    setSaving(true);
    const { error } = await supabase.rpc("book_appointment_multi", {
      _barber: barberId, _services: selected, _starts: new Date(`${day}T${time}:00-05:00`).toISOString(),
      _name: form.name, _phone: form.phone, _email: form.email, _payment: pay,
    });
    setSaving(false);
    if (error) { toast.error(error.message); void busy.refetch(); return; }
    setDone(true);
  }

  if (done) {
    const b = barbers.data?.find((x) => x.id === barberId);
    return (
      <section className="mx-auto max-w-xl px-4 py-24 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
        <h1 className="mt-6 text-6xl">¡Cita confirmada!</h1>
        <p className="mt-4 text-muted-foreground">{chosen.map((s) => s.name).join(" + ")} con {b?.name} el {day} a las {time}.</p>
        {toPay > 0 && <p className="mt-2 text-sm text-muted-foreground">Pago en línea de {cop(toPay)}: te enviaremos el enlace de pago muy pronto.</p>}
        <Button asChild variant="gold" size="xl" className="mt-10"><Link to="/">Volver al inicio</Link></Button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <p className="eyebrow">Agenda en línea</p>
      <h1 className="gold-line mt-3 text-6xl md:text-8xl">Reserva tu cita</h1>
      <form onSubmit={submit} className="mt-10 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <div>
          <h2 className="text-3xl">Selecciona servicios</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {(["hombre", "mujer"] as const).map((c) => (
              <button type="button" key={c} onClick={() => setCat(c)}
                className={cn("border p-3 font-display text-xl uppercase tracking-widest transition-colors", cat === c ? "border-primary bg-gold text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/50")}>
                {c === "hombre" ? "Barbería · Hombre" : "Belleza · Mujer"}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-4">
            {(services.data ?? []).filter((s) => (s.category ?? "hombre") === cat).map((s) => {
              const on = selected.includes(s.id);
              return (
                <button type="button" key={s.id} onClick={() => toggle(s.id)}
                  className={cn("relative flex w-full gap-5 border bg-card p-5 text-left transition-colors md:p-7", on ? "border-primary" : "border-border hover:border-primary/50")}>
                  {on && <span className="absolute right-0 top-0 grid h-7 w-7 place-items-center bg-gold text-primary-foreground"><Check className="h-4 w-4" /></span>}
                  <span className="grid h-16 w-16 shrink-0 place-items-center border border-border bg-background md:h-20 md:w-20"><Scissors className="h-5 w-5 text-muted-foreground" /></span>
                  <span className="flex-1">
                    <span className="flex items-start justify-between gap-4">
                      <span className="font-display text-2xl md:text-3xl">{s.name}</span>
                      <span className="text-right"><span className="block text-[10px] uppercase tracking-widest text-muted-foreground">Precio</span><span className="font-display text-2xl text-primary">{cop(s.price)}</span></span>
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{s.description}</span>
                    <span className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary"><Clock className="h-3.5 w-3.5" /> Duración: {s.duration_min} min</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20">
          <Panel title="Elige tu barbero">
            {(barbers.data ?? []).length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">No hay barberos disponibles en este momento.</p> : (
              <div className="grid gap-2">
                {(barbers.data ?? []).map((b) => (
                  <button type="button" key={b.id} onClick={() => { setBarberId(b.id); setTime(undefined); }}
                    className={cn("flex items-center gap-3 border p-3 text-left transition-colors", barberId === b.id ? "border-primary bg-accent" : "border-border hover:border-primary/50")}>
                    <span className="grid h-10 w-10 place-items-center bg-gold font-display text-xl text-primary-foreground">{b.name[0]}</span>
                    <span><span className="block font-display text-lg">{b.name}</span><span className="text-xs text-muted-foreground">{b.bio}</span></span>
                  </button>
                ))}
              </div>
            )}
          </Panel>

          <div className="border border-border bg-card">
            <DateCalendar value={day ?? ""} min={todayBogota()} onChange={(v) => { setDay(v); setTime(undefined); }} />
            <div className="px-5 pb-5">
              <h3 className="text-xl">Horarios disponibles</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {!day ? <p className="w-full py-2 text-center text-xs text-muted-foreground">Selecciona fecha para ver horarios</p>
                  : !selected.length || !barberId ? <p className="w-full py-2 text-center text-xs text-muted-foreground">Elige servicios y barbero</p>
                  : slots.length === 0 ? <p className="w-full py-2 text-center text-xs text-muted-foreground">No hay horarios libres este día</p>
                  : slots.map((t) => (
                    <button type="button" key={t} onClick={() => setTime(t)}
                      className={cn("border border-border px-3 py-1.5 font-display text-lg transition-colors hover:border-primary", time === t && "border-primary bg-gold text-primary-foreground")}>{t}</button>
                  ))}
              </div>
            </div>
          </div>

          <Panel title="Datos de contacto">
            <div className="space-y-3">
              <div><Label className="text-[11px] uppercase tracking-widest text-primary">Nombre</Label><Input required placeholder="Tu nombre completo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label className="text-[11px] uppercase tracking-widest text-primary">Email</Label><Input type="email" placeholder="tucorreo@ejemplo.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><Label className="text-[11px] uppercase tracking-widest text-primary">Teléfono</Label><Input required type="tel" placeholder="+57 300 000 0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="mt-6 border-t border-border pt-5">
              <h3 className="text-2xl">Resumen</h3>
              <div className="mt-3 space-y-2 text-sm">
                {chosen.length === 0 ? <p className="text-muted-foreground">Aún no eliges servicios.</p> : chosen.map((s) => (
                  <div key={s.id} className="flex justify-between"><span className="italic text-muted-foreground">{s.name}</span><span className="font-semibold">{cop(s.price)}</span></div>
                ))}
                {time && day && <div className="flex justify-between text-muted-foreground"><span>Fecha</span><span>{day} · {time}</span></div>}
              </div>
              <div className="mt-4 flex items-baseline justify-between border-t border-border pt-4"><span className="font-display text-2xl">Total</span><span className="font-display text-3xl text-primary">{cop(price)}</span></div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {([["none", "En barbería", 0], ["deposit", `Anticipo ${BUSINESS.depositPct}%`, depositAmount(price)], ["full", "Pago total", price]] as const).map(([k, l, v]) => (
                  <button type="button" key={k} onClick={() => setPay(k)} className={cn("border p-2 text-center text-[11px] uppercase tracking-wider transition-colors", pay === k ? "border-primary bg-accent text-primary" : "border-border text-muted-foreground")}>
                    {l}{k !== "none" && <span className="block font-display text-base">{cop(v)}</span>}
                  </button>
                ))}
              </div>
              <Button type="submit" variant="gold" size="xl" className="mt-5 w-full" disabled={saving}>{saving ? "Reservando..." : "Confirmar cita"}</Button>
              <p className="mt-3 text-center text-[11px] uppercase tracking-widest text-muted-foreground">{pay === "none" ? "El pago se realiza en la barbería" : `Pagarás ${cop(toPay)} en línea`}</p>
            </div>
          </Panel>
        </div>
      </form>
    </section>
  );
}
