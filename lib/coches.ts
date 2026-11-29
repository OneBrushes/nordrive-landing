// Coches a la venta: los publica NorDrive desde la app de gestión (Comprados → ficha → «Venta en la web»).
// Se leen en directo de la API de NorDrive, así que aparecen y desaparecen sin tener que regenerar la web.
// La API solo devuelve datos públicos (nunca precios de compra, gastos ni documentos).

export const NORDRIVE_API = process.env.NEXT_PUBLIC_NORDRIVE_API || "https://nordrive-mcp.infonordrive.workers.dev"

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
