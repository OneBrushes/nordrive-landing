"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Calendar, CarFront, Fuel, Gauge, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTallyModal } from "@/contexts/tally-modal-context"
import { CarDetailDialog } from "@/components/car-detail-dialog"
import { cochePath, cocheSlug, fetchCochesVenta, formatEuros, formatKm, type CocheVenta } from "@/lib/coches"
import { photoSrc } from "@/components/car-detail-dialog"
import { withBasePath } from "@/lib/utils"

/**
 * initial = coches publicados al generar la web (salen ya en el HTML, con enlace a su página fija, para Google).
 * Al abrir la página se piden los de ahora mismo: aparecen los nuevos y desaparecen los vendidos sin esperar a regenerar la web.
 */
export function CarsSection({ initial }: { initial?: CocheVenta[] }) {
  const { openModal } = useTallyModal()
  const [coches, setCoches] = useState<CocheVenta[] | null>(initial && initial.length ? initial : null)
  // Coches con página fija (los que había al generar la web): su tarjeta lleva a esa página; los nuevos abren la ventana
  const [withPage] = useState(() => new Set((initial ?? []).map(cocheSlug)))
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<CocheVenta | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchCochesVenta(ctrl.signal)
      .then(list => {
        setCoches(list)
        // Enlace directo a un coche: /coches/?coche=<id>
        const id = new URLSearchParams(window.location.search).get("coche")
        const car = id ? list.find(c => c.id === id) : null
        if (car) setSelected(car)
      })
      .catch(e => { if ((e as Error).name !== "AbortError") { setFailed(true); setCoches(c => (c && c.length ? c : [])) } })
    return () => ctrl.abort()
  }, [])

  const open = (car: CocheVenta | null) => {
    setSelected(car)
    const url = new URL(window.location.href)
    if (car) url.searchParams.set("coche", car.id)
    else url.searchParams.delete("coche")
    window.history.replaceState(null, "", url)
  }

  return (
    <section id="coches-venta" className="py-16 md:py-24 bg-card/10">
      <div className="container mx-auto px-4">
        {/* Encabezado */}
        <div className="max-w-3xl mx-auto text-center mb-12 md:mb-16 space-y-4">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <span className="text-primary text-sm font-semibold tracking-wider uppercase bg-primary/10 px-3 py-1 rounded-full">
              Disponibles ahora
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl md:text-5xl font-bold text-foreground"
          >
            Coches en venta
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}
            className="text-muted-foreground text-base md:text-lg"
          >
            Coches importados de Alemania, revisados y matriculados en España. Pide información de cualquiera y te contestamos enseguida.
          </motion.p>
        </div>

        {coches === null ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl mx-auto" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border overflow-hidden bg-card">
                <div className="aspect-[4/3] bg-muted animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-1/2 rounded bg-muted animate-pulse" />
                  <div className="h-10 rounded-xl bg-muted animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : coches.length === 0 ? (
          <div className="max-w-xl mx-auto text-center rounded-2xl border border-dashed border-border p-10 space-y-4">
            <CarFront className="mx-auto h-10 w-10 text-primary/70" />
            <h2 className="text-xl font-semibold text-foreground">
              {failed ? "No hemos podido cargar los coches" : "Ahora mismo no tenemos coches en stock"}
            </h2>
            <p className="text-muted-foreground">
              {failed ? "Recarga la página en un momento." : "Pero te buscamos el que quieres en Alemania y te lo traemos matriculado. Cuéntanos qué buscas."}
            </p>
            <Button onClick={() => openModal("Coches en venta (sin stock)")} className="rounded-xl">Pide tu coche</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {coches.map((car, index) => (
              <motion.a
                key={car.id}
                href={withBasePath(cochePath(car))}
                onClick={e => {
                  if (withPage.has(cocheSlug(car)) || e.metaKey || e.ctrlKey || e.shiftKey) return
                  e.preventDefault()
                  open(car)
                }}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.08 }}
                className="group flex flex-col text-left bg-card hover:bg-card/80 border border-border hover:border-primary/30 rounded-2xl overflow-hidden transition-all duration-300 shadow-md hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {car.fotos[0] ? (
                    <img src={photoSrc(car.fotos[0])} alt={car.titulo} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="flex h-full items-center justify-center"><CarFront className="h-10 w-10 text-muted-foreground/50" /></div>
                  )}
                  {car.fotos.length > 1 && (
                    <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{car.fotos.length} fotos</span>
                  )}
                </div>
                <div className="p-5 flex-grow flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="font-bold text-lg text-foreground line-clamp-2 group-hover:text-primary transition-colors">{car.titulo}</h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {car.anio && <span className="flex items-center gap-1"><Calendar className="h-4 w-4 text-primary/70" />{car.anio}</span>}
                      {car.km != null && <span className="flex items-center gap-1"><Gauge className="h-4 w-4 text-primary/70" />{formatKm(car.km)}</span>}
                      {car.potencia_cv && <span className="flex items-center gap-1"><Zap className="h-4 w-4 text-primary/70" />{car.potencia_cv} CV</span>}
                      {car.combustible && <span className="flex items-center gap-1"><Fuel className="h-4 w-4 text-primary/70" />{car.combustible}</span>}
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <span className={`font-extrabold text-primary whitespace-nowrap ${car.precio != null ? "text-2xl" : "text-lg"}`}>{car.precio != null ? formatEuros(car.precio) : "Consultar precio"}</span>
                    <span className="shrink-0 rounded-xl bg-primary/90 px-3 py-2 text-sm font-medium text-primary-foreground group-hover:bg-primary">Más información</span>
                  </div>
                </div>
              </motion.a>
            ))}
          </div>
        )}
      </div>
      <CarDetailDialog car={selected} onClose={() => open(null)} hasPage={!!selected && withPage.has(cocheSlug(selected))} />
    </section>
  )
}
