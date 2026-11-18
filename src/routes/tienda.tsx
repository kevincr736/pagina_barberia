import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Scissors } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";

export const Route = createFileRoute("/tienda")({
  head: () => ({ meta: [
    { title: "Tienda — Navaja de Oro" },
    { name: "description", content: "Ceras, aceites, máquinas y ropa oficial con envío a domicilio." },
    { property: "og:title", content: "Tienda — Navaja de Oro" },
    { property: "og:description", content: "Productos profesionales con envío a domicilio." },
  ] }),
  component: Tienda,
});

function Tienda() {
  const match = useMatchRoute();
  const { add } = useCart();
  const { data } = useQuery({ queryKey: ["products"], queryFn: async () => (await supabase.from("products").select("*").eq("active", true).order("created_at")).data ?? [] });
  if (match({ to: "/tienda/$id" })) return <Outlet />;
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <p className="eyebrow">Envíos a todo el país</p>
      <h1 className="gold-line mt-3 text-7xl md:text-9xl">Tienda</h1>
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {(data ?? []).map((p) => (
          <div key={p.id} className="card-gold flex flex-col rounded-sm p-5">
            <Link to="/tienda/$id" params={{ id: p.id }} className="grid aspect-square place-items-center overflow-hidden bg-secondary">
              {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <Scissors className="h-12 w-12 text-primary" />}
            </Link>
            <Link to="/tienda/$id" params={{ id: p.id }}><h2 className="mt-5 text-3xl">{p.name}</h2></Link>
            <p className="flex-1 text-sm text-muted-foreground">{p.description}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="font-display text-3xl text-primary">{cop(p.price)}</span>
              <Button variant="gold" size="sm" disabled={p.stock < 1} onClick={() => { add({ product_id: p.id, name: p.name, price: Number(p.price), image_url: p.image_url }); toast.success("Agregado al carrito"); }}>
                {p.stock < 1 ? "Agotado" : "Agregar"}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
