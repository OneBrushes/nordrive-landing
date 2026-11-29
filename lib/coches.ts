// Coches a la venta: los publica NorDrive desde la app de gestión (Comprados → ficha → «Venta en la web»).
//
// Dos formas de leerlos (misma API, solo datos públicos: nunca precios de compra, gastos ni documentos):
//   - al GENERAR la web (build): una página fija por coche en /coches/<slug>/ para que Google los encuentre.
//     La app vuelve a generar la web al publicar, cambiar o retirar un coche (y GitHub la regenera cada día).
//   - EN DIRECTO en el navegador: la lista se actualiza al momento y la ficha avisa si el coche ya se vendió.

export const NORDRIVE_API = process.env.NEXT_PUBLIC_NORDRIVE_API || "https://nordrive-mcp.infonordrive.workers.dev"
export const SITE_URL = "https://www.nordrivecars.com"

export interface CocheVenta {
  id: string
  titulo: string
  marca: string
  modelo: string
  anio: number | null
  km: number | null
  potencia_cv: number | null
  combustible: string | null
  /** null = «Consultar precio» */
  precio: number | null
  descripcion: string | null
  fotos: string[]
  publicado_en: string | null
}

export async function fetchCochesVenta(signal?: AbortSignal): Promise<CocheVenta[]> {
  const res = await fetch(`${NORDRIVE_API}/api/web/coches`, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = (await res.json()) as { coches?: CocheVenta[] }
  return data.coches ?? []
}

// ---------- al generar la web ----------

let buildCache: Promise<CocheVenta[]> | null = null

/** Coches publicados en el momento de generar la web (una sola petición por build). Si la API falla: lista vacía */
export function getCochesBuild(): Promise<CocheVenta[]> {
  if (process.env.COCHES_SAMPLE === "1") return Promise.resolve(SAMPLE)
  buildCache ??= fetchCochesVenta().catch(e => {
    console.warn(`[coches] no se pudieron leer los coches en venta: ${e instanceof Error ? e.message : e}`)
    return []
  })
  return buildCache
}

/** Página de relleno cuando no hay coches (la exportación estática necesita al menos una página) */
export const PLACEHOLDER_COCHE = "proximamente"

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70)

/** URL amigable y estable: marca-modelo-año + 8 primeros caracteres del id (p. ej. volkswagen-scirocco-r-2014-a339abee) */
export function cocheSlug(car: Pick<CocheVenta, "id" | "titulo" | "anio">): string {
  const base = slugify(`${car.titulo.replace(/\([^)]*\)/g, " ")} ${car.anio ?? ""}`) || "coche"
  return `${base}-${car.id.slice(0, 8)}`
}

export const cochePath = (car: Pick<CocheVenta, "id" | "titulo" | "anio">) => `/coches/${cocheSlug(car)}/`
export const cocheUrl = (car: Pick<CocheVenta, "id" | "titulo" | "anio">) => `${SITE_URL}${cochePath(car)}`

export async function getCochesSlugs(): Promise<string[]> {
  const slugs = (await getCochesBuild()).map(cocheSlug)
  return slugs.length ? slugs : [PLACEHOLDER_COCHE]
}

export async function getCocheBySlug(slug: string): Promise<CocheVenta | null> {
  return (await getCochesBuild()).find(c => cocheSlug(c) === slug) ?? null
}

/** Descripción para buscadores (máx. ~155 caracteres) */
export function cocheMetaDescription(car: CocheVenta): string {
  const datos = [car.anio, car.km != null ? formatKm(car.km) : null, car.potencia_cv ? `${car.potencia_cv} CV` : null, car.combustible].filter(Boolean).join(", ")
  const precio = car.precio != null ? ` por ${formatEuros(car.precio)}` : ""
  const base = `${car.titulo}${datos ? ` (${datos})` : ""} en venta${precio}. Importado de Alemania y matriculado en España por NorDrive.`
  const extra = car.descripcion ? ` ${car.descripcion.replace(/\s+/g, " ")}` : ""
  const text = base + extra
  return text.length > 158 ? `${text.slice(0, 155).replace(/\s+\S*$/, "")}…` : text
}

/** Datos estructurados schema.org (Car + Offer) para que Google pueda mostrar precio y foto */
export function cocheJsonLd(car: CocheVenta) {
  const url = cocheUrl(car)
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: car.titulo,
    url,
    brand: { "@type": "Brand", name: car.marca },
    model: car.modelo,
    ...(car.anio ? { vehicleModelDate: String(car.anio), productionDate: String(car.anio) } : {}),
    ...(car.km != null ? { mileageFromOdometer: { "@type": "QuantitativeValue", value: car.km, unitCode: "KMT" } } : {}),
    ...(car.combustible ? { fuelType: car.combustible } : {}),
    ...(car.potencia_cv ? { vehicleEngine: { "@type": "EngineSpecification", enginePower: { "@type": "QuantitativeValue", value: car.potencia_cv, unitCode: "BHP" } } } : {}),
    ...(car.fotos.length ? { image: car.fotos.slice(0, 6) } : {}),
    description: car.descripcion || cocheMetaDescription(car),
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "EUR",
      ...(car.precio != null ? { price: car.precio } : {}),
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
      seller: { "@type": "AutoDealer", name: "NorDrive", url: SITE_URL },
    },
  }
}

// ---------- solicitudes ----------

export interface SolicitudInfo {
  coche_id: string
  nombre: string
  email: string
  telefono: string
  mensaje: string
  acepta: boolean
  /** Campo trampa (oculto): los robots lo rellenan */
  empresa: string
}

export async function enviarSolicitud(s: SolicitudInfo): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${NORDRIVE_API}/api/web/solicitud`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(s),
    })
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || "No se ha podido enviar. Inténtalo de nuevo." }
  } catch {
    return { ok: false, error: "Sin conexión. Inténtalo de nuevo." }
  }
}

export const formatEuros = (n: number) => `${n.toLocaleString("es-ES", { maximumFractionDigits: 0, useGrouping: true })} €`
export const formatKm = (n: number) => `${n.toLocaleString("es-ES", { useGrouping: true })} km`

// ---------- datos de ejemplo (solo para revisar en local con COCHES_SAMPLE=1) ----------

const SAMPLE: CocheVenta[] = [
  {
    id: "a339abee-5172-43ea-bc0d-f83b33106f69", titulo: "Volkswagen Scirocco R 2.0 TSI DSG (265 CV)", marca: "Volkswagen", modelo: "Scirocco R",
    anio: 2014, km: 98000, potencia_cv: 265, combustible: "Gasolina", precio: 18990,
    descripcion: "Unidad muy cuidada, libro de mantenimiento al día.\nCambio DSG, llantas de 19\", navegador.",
    fotos: ["/client-with-audi.jpg"], publicado_en: "2026-11-29T10:00:00Z",
  },
]
