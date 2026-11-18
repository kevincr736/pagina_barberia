import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Scissors, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";

export const Route = createFileRoute("/tienda/$id")({
  head: () => ({ meta: [
    { title: "Producto — Navaja de Oro" },
    { name: "description", content: "Detalle de producto de la tienda Navaja de Oro." },
    { property: "og:title", content: "Producto — Navaja de Oro" },
    { property: "og:description", content: "Detalle de producto con envío a domicilio." },
  ] }),
  component: Producto,
});

function Producto() {
  const { id } = Route.useParams();
  const { add } = useCart();
  const { data: p, isLoading } = useQuery({ queryKey: ["product", id], queryFn: async () => (await supabase.from("products").select("*").eq("id", id).maybeSingle()).data });
  if (isLoading) return <p className="p-16 text-center text-muted-foreground">Cargando...</p>;
  if (!p) return <p className="p-16 text-center text-muted-foreground">Producto no encontrado.</p>;
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-2">
      <div className="grid aspect-square place-items-center overflow-hidden border border-border bg-secondary">
        {p.image_url ? <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" /> : <Scissors className="h-20 w-20 text-primary" />}
      </div>
      <div>
        <Link to="/tienda" className="flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Tienda</Link>
        <h1 className="mt-6 text-6xl md:text-7xl">{p.name}</h1>
        <p className="mt-4 font-display text-5xl text-gold">{cop(p.price)}</p>
        <p className="mt-6 text-muted-foreground">{p.description}</p>
        <p className="mt-4 text-sm">{p.stock > 0 ? `${p.stock} disponibles` : "Agotado"}</p>
        <Button variant="gold" size="xl" className="mt-8" disabled={p.stock < 1} onClick={() => { add({ product_id: p.id, name: p.name, price: Number(p.price), image_url: p.image_url }); toast.success("Agregado al carrito"); }}>Agregar al carrito</Button>
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Truck className="h-4 w-4 text-primary" /> Envío a domicilio a todo el país</p>
      </div>
    </section>
  );
}
