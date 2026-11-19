import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Acceso — Navaja de Oro" },
    { name: "description", content: "Acceso al panel de administración." },
    { property: "og:title", content: "Acceso — Navaja de Oro" },
    { property: "og:description", content: "Acceso al panel de administración." },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return void toast.error("Correo o contraseña incorrectos");
      nav({ to: "/admin" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/admin" } });
      setBusy(false);
      if (error) return void toast.error(error.message);
      toast.success("Revisa tu correo para confirmar la cuenta");
    }
  }
  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) return void toast.error("No se pudo entrar con Google");
    if (!r.redirected) nav({ to: "/admin" });
  }

  return (
    <section className="mx-auto max-w-md px-4 py-20">
      <p className="eyebrow">Equipo</p>
      <h1 className="gold-line mt-3 text-6xl">{mode === "in" ? "Iniciar sesión" : "Crear cuenta"}</h1>
      <form onSubmit={submit} className="mt-10 space-y-4">
        <div><Label>Correo</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label>Contraseña</Label><Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>{mode === "in" ? "Entrar" : "Registrarme"}</Button>
      </form>
      <Button variant="outline" className="mt-3 w-full" onClick={google}>Continuar con Google</Button>
      <button className="mt-6 text-sm text-muted-foreground hover:text-primary" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Inicia sesión"}
      </button>
    </section>
  );
}
