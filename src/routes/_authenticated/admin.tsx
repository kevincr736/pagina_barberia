import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase as sb } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { commission, cop } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Panel — BarberSosa" }, { name: "description", content: "Administración de la barbería." }, { property: "og:title", content: "Panel — BarberSosa" }, { property: "og:description", content: "Administración." }, { name: "robots", content: "noindex" }] }),
  component: Admin,
});

const month = () => new Date().toISOString().slice(0, 7);
type Named = { name: string } | null;
const nm = (x: unknown) => (x as Named)?.name ?? "";

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return <div className="border border-border bg-card p-5"><p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p><p className={`mt-1 font-display text-4xl ${tone ?? "text-gold"}`}>{value}</p></div>;
}

function Admin() {
  const { isAdmin, loading } = useSession();
  const nav = useNavigate();
  const qc = useQueryClient();
  async function logout() { await qc.cancelQueries(); qc.clear(); await sb.auth.signOut(); nav({ to: "/auth", replace: true }); }
  if (loading) return <p className="p-16 text-center text-muted-foreground">Cargando...</p>;
  if (!isAdmin) return <div className="p-16 text-center"><h1 className="text-5xl">Sin acceso</h1><p className="mt-2 text-muted-foreground">Tu cuenta no es de administrador.</p><Button className="mt-6" variant="outline" onClick={logout}>Salir</Button></div>;
  const tabs = ["resumen", "turnos", "contabilidad", "comisiones", "inventario", "pedidos", "publicaciones", "equipo"];
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex items-center justify-between"><h1 className="gold-line text-6xl">Panel</h1><Button variant="outline" onClick={logout}><LogOut /> Salir</Button></div>
      <Tabs defaultValue="resumen" className="mt-8">
        <TabsList className="flex h-auto flex-wrap justify-start">
          {tabs.map((t) => <TabsTrigger key={t} value={t} className="capitalize">{t}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="resumen"><Resumen /></TabsContent>
        <TabsContent value="turnos"><Turnos /></TabsContent>
        <TabsContent value="contabilidad"><Contabilidad /></TabsContent>
        <TabsContent value="comisiones"><Comisiones /></TabsContent>
        <TabsContent value="inventario"><Inventario /></TabsContent>
        <TabsContent value="pedidos"><Pedidos /></TabsContent>
        <TabsContent value="publicaciones"><Publicaciones /></TabsContent>
        <TabsContent value="equipo"><Equipo /></TabsContent>
      </Tabs>
    </section>
  );
}

const useTx = () => useQuery({ queryKey: ["tx"], queryFn: async () => (await sb.from("transactions").select("*").order("occurred_on", { ascending: false })).data ?? [] });
const useAppts = () => useQuery({ queryKey: ["appts"], queryFn: async () => (await sb.from("appointments").select("*, services(name), barbers(name)").order("starts_at", { ascending: false })).data ?? [] });

function Resumen() {
  const tx = useTx();
  const appts = useAppts();
  const byMonth = useMemo(() => {
    const m: Record<string, { mes: string; ingresos: number; gastos: number }> = {};
    for (const t of tx.data ?? []) {
      const k = t.occurred_on.slice(0, 7);
      m[k] ??= { mes: k, ingresos: 0, gastos: 0 };
      if (t.type === "ingreso") m[k].ingresos += Number(t.amount); else m[k].gastos += Number(t.amount);
    }
    return Object.values(m).sort((a, b) => a.mes.localeCompare(b.mes)).slice(-6);
  }, [tx.data]);
  const cur = byMonth.find((x) => x.mes === month()) ?? { ingresos: 0, gastos: 0 };
  const top = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of appts.data ?? []) if (a.status === "completado") { const n = nm(a.services); c[n] = (c[n] ?? 0) + 1; }
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [appts.data]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
  return (
    <div className="mt-6 space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Ingresos del mes" value={cop(cur.ingresos)} />
        <Stat label="Gastos del mes" value={cop(cur.gastos)} tone="text-destructive" />
        <Stat label="Ganancia del mes" value={cop(cur.ingresos - cur.gastos)} />
        <Stat label="Turnos hoy" value={String((appts.data ?? []).filter((a) => new Date(a.starts_at).toLocaleDateString("en-CA", { timeZone: "America/Bogota" }) === today && a.status !== "cancelado").length)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="border border-border bg-card p-5">
          <h2 className="text-3xl">Reporte mensual</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer><BarChart data={byMonth}><CartesianGrid stroke="var(--border)" /><XAxis dataKey="mes" stroke="var(--muted-foreground)" /><YAxis stroke="var(--muted-foreground)" /><Tooltip formatter={(v) => cop(Number(v))} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }} /><Bar dataKey="ingresos" fill="var(--primary)" /><Bar dataKey="gastos" fill="var(--destructive)" /></BarChart></ResponsiveContainer>
          </div>
        </div>
        <div className="border border-border bg-card p-5">
          <h2 className="text-3xl">Servicios más vendidos</h2>
          <ul className="mt-4 space-y-2">{top.length === 0 ? <li className="text-sm text-muted-foreground">Aún sin turnos completados.</li> : top.map(([n, c]) => <li key={n} className="flex justify-between border-b border-border pb-2"><span>{n}</span><span className="text-primary">{c}</span></li>)}</ul>
        </div>
      </div>
    </div>
  );
}

const statusTone: Record<string, string> = { pendiente: "text-primary", confirmado: "text-success", completado: "text-muted-foreground", cancelado: "text-destructive" };
const payLabel: Record<string, string> = { none: "en barbería", deposit: "anticipo", full: "completo" };

function Turnos() {
  const qc = useQueryClient();
  const [day, setDay] = useState(new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" }));
  const { data } = useAppts();
  const list = (data ?? []).filter((a) => !day || new Date(a.starts_at).toLocaleDateString("en-CA", { timeZone: "America/Bogota" }) === day).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  async function setStatus(a: (typeof list)[number], status: string) {
    const { error } = await sb.from("appointments").update({ status }).eq("id", a.id);
    if (error) return void toast.error(error.message);
    if (status === "completado") {
      await sb.from("transactions").insert({ type: "ingreso", category: "servicio", amount: a.price, description: `${nm(a.services)} - ${a.customer_name}`, barber_id: a.barber_id, occurred_on: new Date(a.starts_at).toLocaleDateString("en-CA", { timeZone: "America/Bogota" }) });
      qc.invalidateQueries({ queryKey: ["tx"] });
    }
    qc.invalidateQueries({ queryKey: ["appts"] });
  }
  return (
    <div className="mt-6">
      <div className="flex items-center gap-3"><Input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="max-w-xs" /><Button variant="ghost" onClick={() => setDay("")}>Ver todos</Button></div>
      <div className="mt-4 space-y-2">
        {list.length === 0 && <p className="text-muted-foreground">No hay turnos.</p>}
        {list.map((a) => (
          <div key={a.id} className="flex flex-col gap-3 border border-border bg-card p-4 md:flex-row md:items-center">
            <div className="font-display text-3xl text-primary">{new Date(a.starts_at).toLocaleString("es-CO", { dateStyle: day ? undefined : "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Bogota" })}</div>
            <div className="flex-1"><p className="font-semibold">{a.customer_name} · {a.customer_phone}</p><p className="text-sm text-muted-foreground">{a.service_names ?? nm(a.services)} con {nm(a.barbers)} · {cop(a.price)} · Pago: {payLabel[a.payment_type]} ({cop(a.amount_paid)} pagado)</p></div>
            <span className={`text-sm uppercase tracking-widest ${statusTone[a.status] ?? ""}`}>{a.status}</span>
            <div className="flex gap-2">
              {a.status === "pendiente" && <Button size="sm" variant="outline" onClick={() => setStatus(a, "confirmado")}>Confirmar</Button>}
              {(a.status === "pendiente" || a.status === "confirmado") && <Button size="sm" variant="gold" onClick={() => setStatus(a, "completado")}>Completado</Button>}
              {(a.status === "pendiente" || a.status === "confirmado") && <Button size="sm" variant="ghost" onClick={() => setStatus(a, "cancelado")}>Cancelar</Button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Contabilidad() {
  const qc = useQueryClient();
  const tx = useTx();
  const [f, setF] = useState({ type: "gasto", category: "", amount: "", description: "", occurred_on: new Date().toISOString().slice(0, 10) });
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.from("transactions").insert({ ...f, amount: Number(f.amount), category: f.category || "general" });
    if (error) return void toast.error(error.message);
    setF({ ...f, amount: "", description: "" }); qc.invalidateQueries({ queryKey: ["tx"] }); toast.success("Movimiento guardado");
  }
  async function del(id: string) { await sb.from("transactions").delete().eq("id", id); qc.invalidateQueries({ queryKey: ["tx"] }); }
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={add} className="space-y-3 border border-primary bg-card p-5">
        <h2 className="text-3xl">Nuevo movimiento</h2>
        <div className="flex gap-2">{["ingreso", "gasto"].map((t) => <Button key={t} type="button" variant={f.type === t ? "gold" : "outline"} className="flex-1 capitalize" onClick={() => setF({ ...f, type: t })}>{t}</Button>)}</div>
        <div><Label>Monto</Label><Input required type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><Label>Categoría</Label><Input placeholder="arriendo, insumos, servicios..." value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></div>
        <div><Label>Descripción</Label><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <div><Label>Fecha</Label><Input type="date" value={f.occurred_on} onChange={(e) => setF({ ...f, occurred_on: e.target.value })} /></div>
        <Button type="submit" variant="gold" className="w-full">Guardar</Button>
      </form>
      <div className="space-y-2">
        {(tx.data ?? []).length === 0 && <p className="text-muted-foreground">Sin movimientos aún.</p>}
        {(tx.data ?? []).map((t) => (
          <div key={t.id} className="flex items-center gap-4 border border-border bg-card p-3">
            <span className="w-24 text-sm text-muted-foreground">{t.occurred_on}</span>
            <span className="flex-1"><span className="capitalize">{t.category}</span> <span className="text-sm text-muted-foreground">{t.description}</span></span>
            <span className={t.type === "ingreso" ? "text-success" : "text-destructive"}>{t.type === "ingreso" ? "+" : "−"}{cop(t.amount)}</span>
            <Button size="icon" variant="ghost" onClick={() => del(t.id)} aria-label="Borrar"><Trash2 /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Comisiones() {
  const [m, setM] = useState(month());
  const barbers = useQuery({ queryKey: ["admin-barbers"], queryFn: async () => (await sb.from("barbers").select("*").order("name")).data ?? [] });
  const appts = useAppts();
  return (
    <div className="mt-6">
      <Input type="month" value={m} onChange={(e) => setM(e.target.value)} className="max-w-xs" />
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {(barbers.data ?? []).map((b) => {
          const done = (appts.data ?? []).filter((a) => a.barber_id === b.id && a.status === "completado" && a.starts_at.startsWith(m));
          const total = done.reduce((s, a) => s + Number(a.price), 0);
          return (
            <div key={b.id} className="border border-border bg-card p-5">
              <h3 className="text-3xl">{b.name}</h3>
              <p className="text-sm text-muted-foreground">{done.length} servicios · {cop(total)} facturado · {b.commission_pct}%</p>
              <p className="mt-3 text-xs uppercase tracking-widest text-muted-foreground">Comisión a pagar</p>
              <p className="font-display text-4xl text-gold">{cop(commission(total, Number(b.commission_pct)))}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Inventario() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-products"], queryFn: async () => (await sb.from("products").select("*").order("created_at")).data ?? [] });
  const empty = { name: "", description: "", price: "", stock: "", image_url: "" };
  const [f, setF] = useState(empty);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-products"] }); qc.invalidateQueries({ queryKey: ["products"] }); };
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.from("products").insert({ name: f.name, description: f.description, price: Number(f.price), stock: Number(f.stock || 0), image_url: f.image_url || null });
    if (error) return void toast.error(error.message);
    setF(empty); refresh(); toast.success("Producto creado");
  }
  async function upd(id: string, patch: { price?: number; stock?: number; active?: boolean }) { await sb.from("products").update(patch).eq("id", id); refresh(); }
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={add} className="space-y-3 border border-primary bg-card p-5">
        <h2 className="text-3xl">Nuevo producto</h2>
        <div><Label>Nombre</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><Label>Descripción</Label><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-2"><div><Label>Precio</Label><Input required type="number" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div><div><Label>Stock</Label><Input type="number" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></div></div>
        <div><Label>Link de la foto</Label><Input placeholder="https://..." value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} /></div>
        <Button type="submit" variant="gold" className="w-full">Crear</Button>
      </form>
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Producto · Precio · Stock</p>
        {(data ?? []).map((p) => (
          <div key={p.id} className="grid items-center gap-3 border border-border bg-card p-3 sm:grid-cols-[1fr_120px_90px_auto]">
            <span className="font-semibold">{p.name}{!p.active && <span className="ml-2 text-xs text-muted-foreground">(oculto)</span>}</span>
            <Input type="number" defaultValue={Number(p.price)} onBlur={(e) => upd(p.id, { price: Number(e.target.value) })} aria-label="Precio" />
            <Input type="number" defaultValue={p.stock} onBlur={(e) => upd(p.id, { stock: Number(e.target.value) })} aria-label="Stock" className={p.stock < 3 ? "border-destructive" : ""} />
            <Button size="sm" variant="outline" onClick={() => upd(p.id, { active: !p.active })}>{p.active ? "Ocultar" : "Mostrar"}</Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pedidos() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["orders"], queryFn: async () => (await sb.from("orders").select("*, order_items(*)").order("created_at", { ascending: false })).data ?? [] });
  async function setStatus(o: { id: string; total: number; customer_name: string }, status: string) {
    await sb.from("orders").update({ status }).eq("id", o.id);
    if (status === "pagado") await sb.from("transactions").insert({ type: "ingreso", category: "tienda", amount: o.total, description: `Pedido ${o.customer_name}` });
    qc.invalidateQueries({ queryKey: ["orders"] }); qc.invalidateQueries({ queryKey: ["tx"] });
  }
  return (
    <div className="mt-6 space-y-2">
      {(data ?? []).length === 0 && <p className="text-muted-foreground">Sin pedidos aún.</p>}
      {(data ?? []).map((o) => (
        <div key={o.id} className="border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-semibold">{o.customer_name} · {o.email} · {o.phone}</p><p className="text-sm text-muted-foreground">{o.address}, {o.city}</p></div>
            <div className="flex items-center gap-3"><span className="font-display text-3xl text-primary">{cop(o.total)}</span><span className="text-sm uppercase tracking-widest">{o.status}</span>
              {o.status === "pendiente" && <Button size="sm" variant="gold" onClick={() => setStatus(o, "pagado")}>Marcar pagado</Button>}
              {o.status === "pagado" && <Button size="sm" variant="outline" onClick={() => setStatus(o, "enviado")}>Marcar enviado</Button>}
            </div>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{o.order_items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
        </div>
      ))}
    </div>
  );
}

function Publicaciones() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-posts"], queryFn: async () => (await sb.from("posts").select("*").order("created_at", { ascending: false })).data ?? [] });
  const empty = { kind: "articulo", title: "", body: "", media_url: "" };
  const [f, setF] = useState(empty);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-posts"] }); qc.invalidateQueries({ queryKey: ["posts"] }); };
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.from("posts").insert({ ...f, media_url: f.media_url || null });
    if (error) return void toast.error(error.message);
    setF(empty); refresh(); toast.success("Publicado");
  }
  async function del(id: string) { await sb.from("posts").delete().eq("id", id); refresh(); }
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={add} className="space-y-3 border border-primary bg-card p-5">
        <h2 className="text-3xl">Nueva publicación</h2>
        <div className="flex gap-2">{([["articulo", "Artículo"], ["video", "Video"], ["foto", "Foto"]] as const).map(([k, l]) => <Button key={k} type="button" size="sm" variant={f.kind === k ? "gold" : "outline"} className="flex-1" onClick={() => setF({ ...f, kind: k })}>{l}</Button>)}</div>
        <div><Label>Título</Label><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div><Label>Link de foto o video (YouTube, imagen, mp4)</Label><Input placeholder="https://..." value={f.media_url} onChange={(e) => setF({ ...f, media_url: e.target.value })} /></div>
        <div><Label>Texto</Label><Textarea rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
        <Button type="submit" variant="gold" className="w-full">Publicar</Button>
      </form>
      <div className="space-y-2">
        {(data ?? []).map((p) => (
          <div key={p.id} className="flex items-center gap-3 border border-border bg-card p-3">
            <span className="eyebrow w-20">{p.kind}</span><span className="flex-1">{p.title}</span>
            <Button size="icon" variant="ghost" onClick={() => del(p.id)} aria-label="Borrar"><Trash2 /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Equipo() {
  const qc = useQueryClient();
  const barbers = useQuery({ queryKey: ["admin-barbers"], queryFn: async () => (await sb.from("barbers").select("*").order("name")).data ?? [] });
  const services = useQuery({ queryKey: ["admin-services"], queryFn: async () => (await sb.from("services").select("*").order("price")).data ?? [] });
  const [b, setB] = useState({ name: "", bio: "", commission_pct: "50" });
  const [s, setS] = useState({ name: "", description: "", price: "", duration_min: "30", category: "hombre" });
  const refresh = () => ["admin-barbers", "admin-services", "barbers", "services"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  async function addB(e: React.FormEvent) { e.preventDefault(); const { error } = await sb.from("barbers").insert({ ...b, commission_pct: Number(b.commission_pct) }); if (error) return void toast.error(error.message); setB({ name: "", bio: "", commission_pct: "50" }); refresh(); }
  async function addS(e: React.FormEvent) { e.preventDefault(); const { error } = await sb.from("services").insert({ ...s, price: Number(s.price), duration_min: Number(s.duration_min) }); if (error) return void toast.error(error.message); setS({ name: "", description: "", price: "", duration_min: "30", category: "hombre" }); refresh(); }
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <div>
        <h2 className="text-4xl">Barberos</h2>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Nombre · Comisión %</p>
        <div className="mt-3 space-y-2">{(barbers.data ?? []).map((x) => (
          <div key={x.id} className="grid grid-cols-[1fr_90px_auto] items-center gap-2 border border-border bg-card p-3">
            <span>{x.name}</span>
            <Input type="number" defaultValue={Number(x.commission_pct)} aria-label="Comisión %" onBlur={async (e) => { await sb.from("barbers").update({ commission_pct: Number(e.target.value) }).eq("id", x.id); refresh(); }} />
            <Button size="sm" variant="outline" onClick={async () => { await sb.from("barbers").update({ active: !x.active }).eq("id", x.id); refresh(); }}>{x.active ? "Activo" : "Inactivo"}</Button>
          </div>))}</div>
        <form onSubmit={addB} className="mt-4 grid gap-2 border border-primary bg-card p-4">
          <Input required placeholder="Nombre" value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} />
          <Input placeholder="Especialidad" value={b.bio} onChange={(e) => setB({ ...b, bio: e.target.value })} />
          <Input type="number" placeholder="Comisión %" value={b.commission_pct} onChange={(e) => setB({ ...b, commission_pct: e.target.value })} />
          <Button variant="gold">Agregar barbero</Button>
        </form>
      </div>
      <div>
        <h2 className="text-4xl">Servicios</h2>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Nombre · Precio · Minutos</p>
        <div className="mt-3 space-y-2">{(services.data ?? []).map((x) => (
          <div key={x.id} className="grid grid-cols-[1fr_110px_70px_auto] items-center gap-2 border border-border bg-card p-3">
            <span>{x.name} <span className="text-xs uppercase text-primary">· {x.category}</span></span>
            <Input type="number" defaultValue={Number(x.price)} aria-label="Precio" onBlur={async (e) => { await sb.from("services").update({ price: Number(e.target.value) }).eq("id", x.id); refresh(); }} />
            <Input type="number" defaultValue={x.duration_min} aria-label="Minutos" onBlur={async (e) => { await sb.from("services").update({ duration_min: Number(e.target.value) }).eq("id", x.id); refresh(); }} />
            <Button size="sm" variant="outline" onClick={async () => { await sb.from("services").update({ active: !x.active }).eq("id", x.id); refresh(); }}>{x.active ? "Activo" : "Inactivo"}</Button>
          </div>))}</div>
        <form onSubmit={addS} className="mt-4 grid gap-2 border border-primary bg-card p-4">
          <Input required placeholder="Nombre" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} />
          <Input placeholder="Descripción" value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2"><Input required type="number" placeholder="Precio" value={s.price} onChange={(e) => setS({ ...s, price: e.target.value })} /><Input type="number" placeholder="Minutos" value={s.duration_min} onChange={(e) => setS({ ...s, duration_min: e.target.value })} /></div>
          <select className="h-10 border border-input bg-background px-3 text-sm" value={s.category} onChange={(e) => setS({ ...s, category: e.target.value })}><option value="hombre">Hombre</option><option value="mujer">Mujer</option></select>
          <Button variant="gold">Agregar servicio</Button>
        </form>
      </div>
    </div>
  );
}
