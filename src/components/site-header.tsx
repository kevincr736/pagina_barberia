import { Link } from "@tanstack/react-router";
import { Menu, ShoppingBag, X } from "lucide-react";
import logo from "@/assets/barbersosa-escudo.png.asset.json";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { useSession } from "@/lib/auth";
import { BUSINESS } from "@/lib/format";

const links = [
  { to: "/", label: "Inicio" },
  { to: "/reservar", label: "Reservar" },
  { to: "/tienda", label: "Tienda" },
  { to: "/galeria", label: "Galería" },
  { to: "/contacto", label: "Contacto" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const { isAdmin, user } = useSession();
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo.url} alt="Escudo BarberSosa" className="h-12 w-12 object-contain" />
          <span className="font-display text-3xl tracking-wide text-gold">{BUSINESS.name}</span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <Link key={l.to} to={l.to} activeOptions={{ exact: l.to === "/" }} className="text-sm uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary data-[status=active]:text-primary">
              {l.label}
            </Link>
          ))}
          {user && isAdmin && <Link to="/admin" className="text-sm uppercase tracking-widest text-primary">Panel</Link>}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/carrito" className="relative p-2 text-foreground hover:text-primary" aria-label="Carrito">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{count}</span>}
          </Link>
          <Button asChild variant="gold" size="sm" className="hidden sm:inline-flex"><Link to="/reservar">Agendar</Link></Button>
          <button className="p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menú">{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col border-t border-border bg-background px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="py-3 text-sm uppercase tracking-widest text-muted-foreground data-[status=active]:text-primary">{l.label}</Link>
          ))}
          {user && isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="py-3 text-sm uppercase tracking-widest text-primary">Panel</Link>}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-muted-foreground md:grid-cols-3">
        <div>
          <img src={logo.url} alt="Escudo BarberSosa" className="h-24 w-24 object-contain" />
          <p className="font-display text-2xl text-gold">{BUSINESS.name}</p>
          <p className="mt-2">Barbería clásica con estilo moderno.</p>
        </div>
        <div><p className="eyebrow mb-2">Visítanos</p><p>{BUSINESS.address}</p><p>{BUSINESS.hours}</p></div>
        <div><p className="eyebrow mb-2">Equipo</p><Link to="/auth" className="hover:text-primary">Acceso administración</Link></div>
      </div>
    </footer>
  );
}
