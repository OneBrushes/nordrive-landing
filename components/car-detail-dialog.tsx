"use client"

// Ficha de un coche en venta: fotos, datos, descripción y formulario «Solicitar información».
// Se usa en la ventana de /coches y en la página fija /coches/<slug>/. La solicitud llega a NorDrive en la app de gestión,
// en la ficha de ese coche, con aviso al móvil.
import { useEffect, useState } from "react"
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, Fuel, Gauge, Loader2, Zap } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cochePath, enviarSolicitud, formatEuros, formatKm, type CocheVenta } from "@/lib/coches"
import { withBasePath } from "@/lib/utils"

/** Fotos: las de Supabase son URLs completas; las locales (ejemplos) llevan el basePath */
export const photoSrc = (u: string) => (/^https?:\/\//.test(u) ? u : withBasePath(u))

export function CarDetailDialog({ car, onClose, hasPage }: { car: CocheVenta | null; onClose: () => void; hasPage?: boolean }) {
  return (
    <Dialog open={!!car} onOpenChange={o => { if (!o) onClose() }}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-4xl sm:max-w-4xl overflow-y-auto p-0 gap-0 sm:rounded-2xl">
        {car && <CarDetail car={car} variant="dialog" pageLink={hasPage ? withBasePath(cochePath(car)) : undefined} />}
      </DialogContent>
    </Dialog>
  )
}

export function CarDetail({ car, variant, pageLink, unavailable }: {
  car: CocheVenta
  variant: "dialog" | "page"
  /** Enlace a la página fija del coche (solo en la ventana, si existe) */
  pageLink?: string
  /** El coche ya no está a la venta (se vendió después de generar la página) */
  unavailable?: boolean
}) {
  const [index, setIndex] = useState(0)
  const n = car.fotos.length
  const go = (d: number) => setIndex(i => (i + d + n) % n)

  useEffect(() => {
    if (n < 2) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setIndex(i => (i - 1 + n) % n)
      if (e.key === "ArrowRight") setIndex(i => (i + 1) % n)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [n])

  const specs = [
    car.anio ? { icon: Calendar, label: "Año", value: String(car.anio) } : null,
    car.km != null ? { icon: Gauge, label: "Kilómetros", value: formatKm(car.km) } : null,
    car.potencia_cv ? { icon: Zap, label: "Potencia", value: `${car.potencia_cv} CV` } : null,
    car.combustible ? { icon: Fuel, label: "Combustible", value: car.combustible } : null,
  ].filter(Boolean) as { icon: typeof Calendar; label: string; value: string }[]

  const price = car.precio != null ? formatEuros(car.precio) : "Consultar precio"
  const isPage = variant === "page"

  return (
    <div className={isPage ? "overflow-hidden rounded-2xl border border-border bg-card shadow-md" : undefined}>
      {/* Fotos */}
      <div className={`relative aspect-[4/3] sm:aspect-[16/9] w-full bg-muted ${isPage ? "md:aspect-auto md:h-[min(62vh,520px)]" : ""}`}>
        {n > 0 ? (
          <img src={photoSrc(car.fotos[index])} alt={`${car.titulo} · foto ${index + 1}`} className="h-full w-full object-cover" />
        ) : null}
        {n > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Foto anterior" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white backdrop-blur hover:bg-black/70"><ChevronLeft className="h-5 w-5" /></button>
            <button onClick={() => go(1)} aria-label="Foto siguiente" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white backdrop-blur hover:bg-black/70"><ChevronRight className="h-5 w-5" /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{index + 1}/{n}</span>
          </>
        )}
        {unavailable && (
          <div className="absolute inset-x-0 top-0 bg-foreground/85 px-4 py-2 text-center text-sm font-medium text-background">
            Este coche ya no está disponible
          </div>
        )}
      </div>
      {n > 1 && (
        <div className="flex gap-2 overflow-x-auto px-4 pt-3 pb-1">
          {car.fotos.map((src, i) => (
            <button key={`${src}-${i}`} onClick={() => setIndex(i)} aria-label={`Ver foto ${i + 1}`}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 transition ${i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}>
              <img src={photoSrc(src)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Datos */}
        <div className="space-y-4 min-w-0">
          <div>
            {isPage ? (
              <>
                <h1 className="text-2xl md:text-3xl font-bold leading-tight text-foreground">{car.titulo}</h1>
                <p className="mt-1 whitespace-nowrap text-3xl font-extrabold text-primary">{price}</p>
              </>
            ) : (
              <>
                <DialogTitle className="text-2xl font-bold leading-tight">{car.titulo}</DialogTitle>
                <DialogDescription className="mt-1 whitespace-nowrap text-3xl font-extrabold text-primary">{price}</DialogDescription>
              </>
            )}
          </div>
          {specs.length > 0 && (
            <dl className="grid grid-cols-2 gap-2">
              {specs.map(s => (
                <div key={s.label} className="rounded-xl border border-border bg-card/50 p-3">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><s.icon className="h-3.5 w-3.5 text-primary/70" />{s.label}</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {car.descripcion && <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{car.descripcion}</p>}
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary mt-0.5" />Importado de Alemania y matriculado en España</li>
            <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary mt-0.5" />Te enseñamos el historial y la documentación</li>
          </ul>
          {pageLink && (
            <a href={pageLink} className="inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">Abrir la ficha completa →</a>
          )}
        </div>

        {/* Formulario */}
        {unavailable ? (
          <div className="self-start rounded-2xl border border-border bg-card/50 p-5 text-center space-y-3">
            <p className="font-semibold text-foreground">Ya se ha vendido</p>
            <p className="text-sm text-muted-foreground">Mira los que tenemos ahora o cuéntanos qué buscas y te lo encontramos.</p>
            <Button asChild className="w-full rounded-xl"><a href={withBasePath("/coches/")}>Ver coches en venta</a></Button>
          </div>
        ) : (
          <LeadForm car={car} />
        )}
      </div>
    </div>
  )
}

function LeadForm({ car }: { car: CocheVenta }) {
  const [form, setForm] = useState({ nombre: "", email: "", telefono: "", mensaje: `Hola, me interesa el ${car.titulo}. ¿Sigue disponible?`, acepta: false, empresa: "" })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.email.trim() && !form.telefono.trim()) { setError("Deja un email o un teléfono para poder contestarte"); return }
    if (!form.acepta) { setError("Tienes que aceptar que usemos tus datos para contestarte"); return }
    setSending(true)
    const r = await enviarSolicitud({ coche_id: car.id, ...form })
    setSending(false)
    if (r.ok) setSent(true)
    else setError(r.error ?? "No se ha podido enviar")
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 text-center space-y-2 self-start">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
        <p className="font-semibold text-foreground">¡Recibido, {form.nombre.split(" ")[0]}!</p>
        <p className="text-sm text-muted-foreground">Te contestamos lo antes posible{form.telefono ? " por teléfono o WhatsApp" : " por email"}.</p>
      </div>
    )
  }

  const input = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-base sm:text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
  return (
    <form onSubmit={submit} className="relative space-y-3 self-start rounded-2xl border border-border bg-card/50 p-4" noValidate>
      <p className="font-semibold text-foreground">Solicitar información</p>
      <input className={input} placeholder="Nombre" autoComplete="name" required value={form.nombre} onChange={set("nombre")} />
      <input className={input} placeholder="Teléfono" type="tel" autoComplete="tel" inputMode="tel" value={form.telefono} onChange={set("telefono")} />
      <input className={input} placeholder="Email" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
      <textarea className={input} rows={3} value={form.mensaje} onChange={set("mensaje")} aria-label="Mensaje" />
      {/* Campo trampa para robots: invisible para las personas */}
      <input type="text" name="empresa" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.empresa} onChange={set("empresa")}
        className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <label className="flex items-start gap-2 text-xs text-muted-foreground">
        <input type="checkbox" checked={form.acepta} onChange={set("acepta")} className="mt-0.5 h-4 w-4 accent-primary" />
        <span>Acepto que NorDrive use estos datos solo para contestarme sobre este coche.</span>
      </label>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" disabled={sending} className="w-full rounded-xl">
        {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Enviando…</> : "Enviar"}
      </Button>
      <p className="text-center text-[11px] text-muted-foreground">Te respondemos normalmente en el mismo día.</p>
    </form>
  )
}
