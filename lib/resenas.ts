// Reseñas del apartado «Clientes felices con sus coches». Se editan desde la app de NorDrive (Solicitudes → Reseñas).
// Se leen al generar la web (salen en el HTML) y otra vez en el navegador, así un cambio se ve al momento.
import { createClient } from "@supabase/supabase-js"
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase"

export interface Resena {
  id: string
  name: string
  location: string | null
  car: string | null
  rating: number
  text: string
  image_url: string | null
}

/** Las que había en la web antes de poder editarlas: se usan si la base de datos no responde */
export const RESENAS_POR_DEFECTO: Resena[] = [
  { id: "1", name: "Carlos M.", location: "Madrid", car: "BMW 320d", rating: 5, text: "Increíble experiencia. Mi BMW llegó en perfectas condiciones y el ahorro fue considerable.", image_url: "/client-with-bmw.jpg" },
  { id: "2", name: "Pablo G.", location: "Barcelona", car: "Audi A4 Avant", rating: 5, text: "Profesionalidad absoluta. Me mantuvieron informada en todo momento del proceso.", image_url: "/client-with-audi.jpg" },
  { id: "3", name: "Miguel R.", location: "Valencia", car: "Mercedes C220", rating: 5, text: "La mejor decisión. Calidad alemana a precio justo y sin complicaciones.", image_url: "/client-with-mercedes.jpg" },
  { id: "4", name: "Ana P.", location: "Sevilla", car: "Volkswagen Golf GTI", rating: 5, text: "Servicio impecable de principio a fin. Totalmente recomendable.", image_url: "/client-with-vw.jpg" },
]

/** Cliente sin sesión (las reseñas visibles son públicas) */
const client = () => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

/** null = no se han podido leer (tabla aún sin crear o sin conexión) */
export async function fetchResenas(): Promise<Resena[] | null> {
  const { data, error } = await client()
    .from("web_reviews")
    .select("id, name, location, car, rating, text, image_url")
    .eq("visible", true)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
  if (error) return null
  return (data ?? []) as Resena[]
}

let buildCache: Promise<Resena[]> | null = null
export function getResenasBuild(): Promise<Resena[]> {
  buildCache ??= fetchResenas().then(r => r ?? RESENAS_POR_DEFECTO).catch(() => RESENAS_POR_DEFECTO)
  return buildCache
}
