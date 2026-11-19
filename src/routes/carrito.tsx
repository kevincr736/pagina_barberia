import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";

export const Route = createFileRoute("/carrito")({
  head: () => ({ meta: [
    { title: "Carrito — Navaja de Oro" },
    { name: "description", content: "Revisa tu carrito y completa tu pedido con envío." },
    { property: "og:title", content: "Carrito — Navaja de Oro" },
    { property: "og:description", content: "Completa tu pedido con envío a domicilio." },
  ] }),
  component: Carrito,
});

function Carrito() {
  const { items, setQty, remove, total, clear } = useCart();
  const [f, setF] = useState({ name: "", email: "", phone: "", address: "", city: "" });
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.rpc("create_order", {
      _name: f.name, _email: f.email, _phone: f.phone, _address: f.address, _city: f.city,
      _items: items.map((i) => ({ product_id: i.product_id, qty: i.qty })),
    });
    setSaving(false);
    if (error) return void toast.error(error.message);
    clear(); setDone(true);
  }

  if (done) return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
      <h1 className="mt-6 text-6xl">¡Pedido recibido!</h1>
      <p className="mt-4 text-muted-foreground">Te escribiremos a tu correo con el enlace de pago y el seguimiento del envío.</p>
      <Button asChild variant="gold" size="xl" className="mt-10"><Link to="/tienda">Seguir comprando</Link></Button>
    </section>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="gold-line text-7xl">Carrito</h1>
      {items.length === 0 ? (
        <div className="mt-10"><p className="text-muted-foreground">Tu carrito está vacío.</p><Button asChild variant="gold" className="mt-6"><Link to="/tienda">Ir a la tienda</Link></Button></div>
      ) : (
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            {items.map((i) => (
              <div key={i.product_id} className="flex items-center gap-4 border border-border bg-card p-4">
                <div className="flex-1"><p className="font-display text-2xl">{i.name}</p><p className="text-sm text-primary">{cop(i.price)}</p></div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="outline" onClick={() => setQty(i.product_id, i.qty - 1)} aria-label="Menos"><Minus /></Button>
                  <span className="w-6 text-center">{i.qty}</span>
                  <Button size="icon" variant="outline" onClick={() => setQty(i.product_id, i.qty + 1)} aria-label="Más"><Plus /></Button>
                </div>
                <Button size="icon" variant="ghost" onClick={() => remove(i.product_id)} aria-label="Quitar"><Trash2 /></Button>
              </div>
            ))}
          </div>
          <form onSubmit={checkout} className="space-y-4 border border-primary bg-card p-6">
            <h2 className="text-3xl">Datos de envío</h2>
            {([["name", "Nombre"], ["email", "Correo"], ["phone", "Celular"], ["address", "Dirección"], ["city", "Ciudad"]] as const).map(([k, l]) => (
              <div key={k}><Label>{l}</Label><Input required={k !== "phone"} type={k === "email" ? "email" : "text"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
            ))}
            <div className="flex justify-between border-t border-border pt-4 font-display text-3xl"><span>Total</span><span className="text-gold">{cop(total)}</span></div>
            <Button type="submit" variant="gold" size="xl" className="w-full" disabled={saving}>{saving ? "Procesando..." : "Hacer pedido"}</Button>
          </form>
        </div>
      )}
    </section>
  );
}
