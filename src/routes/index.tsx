import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, MapPin, Scissors, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { BUSINESS, cop } from "@/lib/format";
import hero from "@/assets/hero-barberia.jpg";
import tools from "@/assets/herramientas.jpg";
import logo from "@/assets/barbersosa-escudo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BarberSosa — Barbería premium en Bogotá" },
      { name: "description", content: "Cortes, fades y barbas con estilo. Agenda tu turno en línea con tu barbero favorito." },
      { property: "og:title", content: "BarberSosa — Barbería premium" },
      { property: "og:description", content: "Agenda tu turno en línea con tu barbero favorito." },
    ],
  }),
  component: Index,
});

const words = ["Fades", "Barbas", "Diseños", "Toalla caliente", "Cortes clásicos", "Estilo"];

function Index() {
  const services = useQuery({ queryKey: ["services"], queryFn: async () => (await supabase.from("services").select("*").eq("active", true).order("price")).data ?? [] });
  const barbers = useQuery({ queryKey: ["barbers"], queryFn: async () => (await supabase.from("barbers").select("*").eq("active", true).order("name")).data ?? [] });
  const products = useQuery({ queryKey: ["products-home"], queryFn: async () => (await supabase.from("products").select("*").eq("active", true).limit(4)).data ?? [] });
  return (
    <>
      <section className="relative isolate flex min-h-[calc(100vh-4rem)] items-center overflow-hidden">
        <img src={hero} alt="Barbero realizando un fade" width={1600} height={912} className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-fade" />
        <div className="absolute inset-0 -z-10 bg-bottom-fade" />
        <div className="mx-auto w-full max-w-7xl px-4 py-20">
          <img src={logo.url} alt="Escudo BarberSosa" className="animate-rise mb-6 h-32 w-32 object-contain md:h-44 md:w-44" />
          <p className="eyebrow animate-rise">Barbería premium · Bogotá</p>
          <h1 className="animate-rise mt-4 text-[18vw] md:text-[9.5rem]">
            <span className="block">Barber</span>
            <span className="block text-gold">Sosa</span>
          </h1>
          <p className="animate-rise mt-6 max-w-md text-lg text-muted-foreground [animation-delay:150ms]">Precisión de campeón en cada corte. Elige tu barbero, tu hora y sal impecable.</p>
          <div className="animate-rise mt-10 flex flex-wrap gap-4 [animation-delay:300ms]">
            <Button asChild variant="gold" size="xl"><Link to="/reservar">Reservar turno <ArrowRight /></Link></Button>
            <Button asChild variant="outline" size="xl" className="border-primary uppercase tracking-widest"><Link to="/tienda">Tienda</Link></Button>
          </div>
          <div className="mt-14 flex flex-wrap gap-8 text-sm uppercase tracking-widest text-muted-foreground">
            <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" />{BUSINESS.hours}</span>
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" />{BUSINESS.address}</span>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-primary bg-gold py-4">
        <div className="animate-marquee flex w-max gap-10 font-display text-3xl text-primary-foreground">
          {[...words, ...words, ...words, ...words].map((w, i) => (
            <span key={i} className="flex items-center gap-10">{w}<Scissors className="h-6 w-6" /></span>
          ))}
        </div>
      </div>

      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-border md:grid-cols-4">
        {[["10+", "Años de oficio"], ["15K", "Cortes realizados"], ["4.9", "Calificación"], ["3", "Barberos expertos"]].map(([n, l]) => (
          <div key={l} className="bg-background p-8 text-center">
            <p className="font-display text-6xl text-gold">{n}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.25em] text-muted-foreground">{l}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><p className="eyebrow">01 — Servicios</p><h2 className="gold-line mt-3 text-6xl md:text-8xl">La carta</h2></div>
          <Button asChild variant="link" className="uppercase tracking-widest"><Link to="/reservar">Agendar ahora <ArrowRight /></Link></Button>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(services.data ?? []).map((s, i) => (
            <Link to="/reservar" key={s.id} className="card-gold group flex flex-col rounded-sm p-7">
              <span className="font-display text-5xl stroke-gold">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-6 text-3xl">{s.name}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{s.description}</p>
              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <span className="font-display text-3xl text-primary">{cop(s.price)}</span>
                <span className="text-xs uppercase tracking-widest text-muted-foreground">{s.duration_min} min</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="relative isolate overflow-hidden border-y border-border">
        <div className="mx-auto grid max-w-7xl items-center gap-0 md:grid-cols-2">
          <img src={tools} alt="Herramientas de barbería doradas" loading="lazy" width={1200} height={912} className="h-full min-h-80 w-full object-cover" />
          <div className="px-6 py-16 md:px-14">
            <p className="eyebrow">02 — El equipo</p>
            <h2 className="gold-line mt-3 text-6xl md:text-7xl">Manos de campeón</h2>
            <div className="mt-10 space-y-5">
              {(barbers.data ?? []).map((b) => (
                <div key={b.id} className="flex items-center gap-5 border-b border-border pb-5">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-sm bg-gold font-display text-3xl text-primary-foreground">{b.name[0]}</div>
                  <div><h3 className="text-2xl">{b.name}</h3><p className="text-sm text-muted-foreground">{b.bio}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-1 text-primary">{[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}<span className="ml-2 text-sm text-muted-foreground">+800 reseñas de 5 estrellas</span></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><p className="eyebrow">03 — Tienda</p><h2 className="gold-line mt-3 text-6xl md:text-8xl">Lleva el estilo</h2></div>
          <Button asChild variant="link" className="uppercase tracking-widest"><Link to="/tienda">Ver todo <ArrowRight /></Link></Button>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(products.data ?? []).map((p) => (
            <Link key={p.id} to="/tienda/$id" params={{ id: p.id }} className="card-gold rounded-sm p-6">
              <div className="grid aspect-square place-items-center overflow-hidden bg-secondary">
                {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <Scissors className="h-12 w-12 text-primary" />}
              </div>
              <h3 className="mt-5 text-2xl">{p.name}</h3>
              <p className="font-display text-2xl text-primary">{cop(p.price)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-4 mb-8 overflow-hidden rounded-sm bg-gold md:mx-auto md:max-w-7xl">
        <div className="flex flex-col items-start justify-between gap-6 p-10 md:flex-row md:items-center md:p-16">
          <h2 className="text-5xl text-primary-foreground md:text-7xl">¿Listo para tu<br />mejor versión?</h2>
          <Button asChild size="xl" className="bg-background text-foreground uppercase tracking-widest hover:bg-background/80"><Link to="/reservar">Reservar turno <ArrowRight /></Link></Button>
        </div>
      </section>
    </>
  );
}
