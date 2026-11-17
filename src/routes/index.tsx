import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { BUSINESS, cop } from "@/lib/format";
import hero from "@/assets/hero-barberia.jpg";
import tools from "@/assets/herramientas.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Navaja de Oro — Barbería premium en Bogotá" },
      { name: "description", content: "Cortes, fades y barbas con estilo. Agenda tu turno en línea con tu barbero favorito." },
      { property: "og:title", content: "Navaja de Oro — Barbería premium" },
      { property: "og:description", content: "Agenda tu turno en línea con tu barbero favorito." },
    ],
  }),
  component: Index,
});

function Index() {
  const services = useQuery({ queryKey: ["services"], queryFn: async () => (await supabase.from("services").select("*").eq("active", true).order("price")).data ?? [] });
  const barbers = useQuery({ queryKey: ["barbers"], queryFn: async () => (await supabase.from("barbers").select("*").eq("active", true).order("name")).data ?? [] });
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={hero} alt="Barbero realizando un fade" width={1600} height={912} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-fade" />
        <div className="mx-auto max-w-6xl px-4 py-28 md:py-44">
          <p className="eyebrow">Desde 2015 · Bogotá</p>
          <h1 className="mt-4 max-w-2xl text-5xl leading-tight md:text-7xl">El arte del <span className="text-gold italic">buen corte</span></h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">Precisión, tradición y estilo. Elige tu barbero, tu hora y llega listo para lucir impecable.</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild variant="gold" size="xl"><Link to="/reservar">Reservar turno</Link></Button>
            <Button asChild variant="outline" size="xl"><Link to="/tienda">Ver tienda</Link></Button>
          </div>
          <div className="mt-12 flex flex-wrap gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" />{BUSINESS.hours}</span>
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" />{BUSINESS.address}</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <p className="eyebrow">Servicios</p>
        <h2 className="mt-2 text-4xl">Nuestra carta</h2>
        <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
          {(services.data ?? []).map((s) => (
            <div key={s.id} className="flex items-start justify-between gap-6 bg-card p-6">
              <div><h3 className="text-xl">{s.name}</h3><p className="mt-1 text-sm text-muted-foreground">{s.description} · {s.duration_min} min</p></div>
              <span className="font-display text-xl text-primary">{cop(s.price)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-12 md:grid-cols-2">
        <img src={tools} alt="Herramientas de barbería doradas" loading="lazy" width={1200} height={912} className="rounded-lg border border-border" />
        <div>
          <p className="eyebrow">El equipo</p>
          <h2 className="mt-2 text-4xl">Manos expertas</h2>
          <div className="mt-8 space-y-6">
            {(barbers.data ?? []).map((b) => (
              <div key={b.id} className="flex gap-4 border-b border-border pb-6">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold font-display text-lg text-primary-foreground">{b.name[0]}</div>
                <div><h3 className="text-lg">{b.name}</h3><p className="text-sm text-muted-foreground">{b.bio}</p></div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-1 text-primary">{[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}<span className="ml-2 text-sm text-muted-foreground">Clientes felices cada día</span></div>
        </div>
      </section>
    </>
  );
}
