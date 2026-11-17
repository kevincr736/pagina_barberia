import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { youtubeEmbed } from "@/lib/format";

export const Route = createFileRoute("/galeria")({
  head: () => ({ meta: [
    { title: "Galería, videos y artículos — Navaja de Oro" },
    { name: "description", content: "Mira nuestros cortes, videos y consejos de cuidado masculino." },
    { property: "og:title", content: "Galería y artículos — Navaja de Oro" },
    { property: "og:description", content: "Cortes, videos y consejos de cuidado." },
  ] }),
  component: Galeria,
});

const label: Record<string, string> = { articulo: "Artículo", video: "Video", foto: "Foto" };

function Galeria() {
  const { data } = useQuery({ queryKey: ["posts"], queryFn: async () => (await supabase.from("posts").select("*").eq("published", true).order("created_at", { ascending: false })).data ?? [] });
  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <p className="eyebrow">Galería</p>
      <h1 className="mt-2 text-5xl">Estilo en acción</h1>
      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {(data ?? []).map((p) => {
          const yt = youtubeEmbed(p.media_url);
          const isVideoFile = p.media_url && /\.(mp4|webm|mov)(\?|$)/i.test(p.media_url);
          return (
            <article key={p.id} className="overflow-hidden rounded-lg border border-border bg-card">
              {yt ? <iframe src={yt} title={p.title} className="aspect-video w-full" allowFullScreen loading="lazy" />
                : isVideoFile ? <video src={p.media_url!} controls className="aspect-video w-full bg-background" />
                : p.media_url ? <img src={p.media_url} alt={p.title} loading="lazy" className="aspect-video w-full object-cover" /> : null}
              <div className="p-6">
                <p className="eyebrow">{label[p.kind] ?? p.kind}</p>
                <h2 className="mt-2 text-2xl">{p.title}</h2>
                {p.body && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{p.body}</p>}
              </div>
            </article>
          );
        })}
        {data?.length === 0 && <p className="text-muted-foreground">Pronto publicaremos contenido.</p>}
      </div>
    </section>
  );
}
