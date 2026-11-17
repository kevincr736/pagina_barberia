export const BUSINESS = {
  name: "Navaja de Oro",
  phone: "+57 300 000 0000",
  whatsapp: "573000000000",
  address: "Calle 85 #12-34, Bogotá",
  hours: "Lun–Sáb 9:00–19:00",
  depositPct: 30,
  openHour: 9,
  closeHour: 19,
  slotMinutes: 15,
};

export const cop = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(n ?? 0));

export function depositAmount(price: number) {
  return Math.round((price * BUSINESS.depositPct) / 100);
}

export function commission(totalServices: number, pct: number) {
  return Math.round((totalServices * pct) / 100);
}

/** Candidate start times (HH:MM) for a day that fit before closing and don't overlap busy ranges. */
export function availableSlots(
  dayISO: string,
  durationMin: number,
  busy: { starts_at: string; ends_at: string }[],
  now = new Date(),
) {
  const out: string[] = [];
  for (let m = BUSINESS.openHour * 60; m + durationMin <= BUSINESS.closeHour * 60; m += BUSINESS.slotMinutes) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    const start = new Date(`${dayISO}T${hh}:${mm}:00-05:00`);
    const end = new Date(start.getTime() + durationMin * 60000);
    if (start <= now) continue;
    const clash = busy.some((b) => new Date(b.starts_at) < end && new Date(b.ends_at) > start);
    if (!clash) out.push(`${hh}:${mm}`);
  }
  return out;
}

export function youtubeEmbed(url?: string | null) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}
