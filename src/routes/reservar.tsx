import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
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
    { title: "Reservar turno — Navaja de Oro" },
    { name: "description", content: "Elige servicio, barbero y hora. Reserva tu turno en línea en segundos." },
    { property: "og:title", content: "Reservar turno — Navaja de Oro" },
    { property: "og:description", content: "Reserva tu turno en línea en segundos." },
  ] }),
  component: Reservar,
});

function todayBogota() {
  return new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-border pt-8">
      <div className="flex items-baseline gap-4"><span className="font-display text-5xl stroke-gold">0{n}</span><h2 className="text-4xl">{title}</h2></div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Reservar() {
  const [serviceId, setServiceId] = useState<string>();
  const [barberId, setBarberId] = useState<string>();
  const [day, setDay] = useState(todayBogota());
  const [time, setTime] = useState<string>();
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [pay, setPay] = useState<"none" | "deposit" | "full">("deposit");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const services = useQuery({ queryKey: ["services"], queryFn: async () => (await supabase.from("services").select("*").eq("active", true).order("price")).data ?? [] });
  const barbers = useQuery({ queryKey: ["barbers"], queryFn: async () => (await supabase.from("barbers").select("*").eq("active", true).order("name")).data ?? [] });
  const busy = useQuery({
    queryKey: ["busy", barberId, day],
    enabled: !!barberId && !!day,
    queryFn: async () => (await supabase.rpc("busy_slots", { _barber: barberId!, _day: day })).data ?? [],
  });
  const service = services.data?.find((s) => s.id === serviceId);
  const slots = useMemo(() => (service && busy.data ? availableSlots(day, service.duration_min, busy.data) : []), [service, busy.data, day]);
  const price = Number(service?.price ?? 0);
  const toPay = pay === "full" ? price : pay === "deposit" ? depositAmount(price) : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceId || !barberId || !time) return void toast.error("Elige servicio, barbero y hora");
    setSaving(true);
    const { data, error } = await supabase.rpc("book_appointment", {
      _barber: barberId, _service: serviceId, _starts: new Date(`${day}T${time}:00-05:00`).toISOString(),
      _name: form.name, _phone: form.phone, _email: form.email, _payment: pay,
    });
    setSaving(false);
    if (error) { toast.error(error.message); void busy.refetch(); return; }
    setDone(data as string);
  }

  if (done) {
    const b = barbers.data?.find((x) => x.id === barberId);
    return (
      <section className="mx-auto max-w-xl px-4 py-24 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
        <h1 className="mt-6 text-6xl">¡Turno reservado!</h1>
        <p className="mt-4 text-muted-foreground">{service?.name} con {b?.name} el {day} a las {time}.</p>
        {toPay > 0 && <p className="mt-2 text-sm text-muted-foreground">Pago en línea de {cop(toPay)}: te enviaremos el enlace de pago muy pronto.</p>}
        <Button asChild variant="gold" size="xl" className="mt-10"><Link to="/">Volver al inicio</Link></Button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <p className="eyebrow">Agenda en línea</p>
      <h1 className="gold-line mt-3 text-7xl md:text-9xl">Reserva tu turno</h1>
      <form onSubmit={submit} className="mt-14 space-y-12">
        <Step n={1} title="Servicio">
          <div className="grid gap-3 sm:grid-cols-2">
            {(services.data ?? []).map((s) => (
              <button type="button" key={s.id} onClick={() => { setServiceId(s.id); setTime(undefined); }}
                className={cn("card-gold rounded-sm p-5 text-left", serviceId === s.id && "border-primary shadow-gold")}>
                <div className="flex justify-between gap-4"><span className="font-display text-2xl">{s.name}</span><span className="font-display text-2xl text-primary">{cop(s.price)}</span></div>
                <p className="text-sm text-muted-foreground">{s.duration_min} min · {s.description}</p>
              </button>
            ))}
          </div>
        </Step>
        <Step n={2} title="Barbero">
          <div className="grid gap-3 sm:grid-cols-3">
            {(barbers.data ?? []).map((b) => (
              <button type="button" key={b.id} onClick={() => { setBarberId(b.id); setTime(undefined); }}
                className={cn("card-gold flex items-center gap-4 rounded-sm p-5 text-left", barberId === b.id && "border-primary shadow-gold")}>
                <span className="grid h-12 w-12 place-items-center rounded-sm bg-gold font-display text-2xl text-primary-foreground">{b.name[0]}</span>
                <span><span className="block font-display text-xl">{b.name}</span><span className="text-xs text-muted-foreground">{b.bio}</span></span>
              </button>
            ))}
          </div>
        </Step>
        <Step n={3} title="Fecha y hora">
          <div className="grid gap-8 md:grid-cols-[auto_1fr]">
          <DateCalendar value={day} min={todayBogota()} onChange={(v) => { setDay(v); setTime(undefined); }} />
          <div className="flex flex-wrap content-start gap-2">
            {!service || !barberId ? <p className="text-sm text-muted-foreground">Primero elige servicio y barbero.</p>
              : slots.length === 0 ? <p className="text-sm text-muted-foreground">No hay horarios libres este día. Prueba otra fecha.</p>
              : slots.map((t) => (
                <button type="button" key={t} onClick={() => setTime(t)}
                  className={cn("rounded-sm border border-border px-4 py-2 font-display text-xl transition-colors hover:border-primary", time === t && "bg-gold text-primary-foreground")}>{t}</button>
              ))}
          </div>
          </div>
        </Step>
        <Step n={4} title="Tus datos y pago">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><Label>Nombre</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Celular</Label><Input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>Correo (opcional)</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {([["deposit", `Anticipo ${BUSINESS.depositPct}%`, depositAmount(price)], ["full", "Pago completo", price], ["none", "Pagar en la barbería", 0]] as const).map(([k, l, v]) => (
              <button type="button" key={k} onClick={() => setPay(k)} className={cn("card-gold rounded-sm p-4 text-left", pay === k && "border-primary shadow-gold")}>
                <span className="block text-sm uppercase tracking-widest">{l}</span>
                <span className="font-display text-2xl text-primary">{service ? cop(v) : "—"}</span>
              </button>
            ))}
          </div>
        </Step>
        <div className="flex flex-col items-start gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">{service ? `${service.name} · ${time ?? "sin hora"} · Total ${cop(price)}` : "Completa los pasos"}</p>
          <Button type="submit" variant="gold" size="xl" disabled={saving}>{saving ? "Reservando..." : "Confirmar reserva"}</Button>
        </div>
      </form>
    </section>
  );
}
