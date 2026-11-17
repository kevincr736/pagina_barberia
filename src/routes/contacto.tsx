import { createFileRoute } from "@tanstack/react-router";
import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUSINESS } from "@/lib/format";

export const Route = createFileRoute("/contacto")({
  head: () => ({ meta: [
    { title: "Contacto — Navaja de Oro" },
    { name: "description", content: "Dirección, horarios y WhatsApp de la barbería Navaja de Oro." },
    { property: "og:title", content: "Contacto — Navaja de Oro" },
    { property: "og:description", content: "Dirección, horarios y WhatsApp de la barbería." },
  ] }),
  component: Contacto,
});

function Contacto() {
  const rows = [
    { icon: MapPin, label: "Dirección", value: BUSINESS.address },
    { icon: Clock, label: "Horario", value: BUSINESS.hours },
    { icon: Phone, label: "Teléfono", value: BUSINESS.phone },
  ];
  return (
    <section className="mx-auto max-w-3xl px-4 py-20">
      <p className="eyebrow">Contacto</p>
      <h1 className="mt-2 text-5xl">Te esperamos</h1>
      <div className="mt-10 space-y-4">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-4 rounded-lg border border-border bg-card p-5">
            <r.icon className="h-5 w-5 text-primary" />
            <div><p className="text-xs uppercase tracking-widest text-muted-foreground">{r.label}</p><p className="text-lg">{r.value}</p></div>
          </div>
        ))}
      </div>
      <Button asChild variant="gold" size="xl" className="mt-8">
        <a href={`https://wa.me/${BUSINESS.whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle /> Escríbenos por WhatsApp</a>
      </Button>
    </section>
  );
}
