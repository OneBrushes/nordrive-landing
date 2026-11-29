// Medición propia y respetuosa con la privacidad: sin cookies, solo un id aleatorio del navegador en localStorage.
//   - visitas: track_page_view (components/page-view-tracker.tsx)
//   - formulario «Pide tu coche»: track_form_event (abierto, empezado, paso N, enviado, cerrado) → estadísticas en la app

const VISITOR_KEY = "nd-visitor"

export function randomId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID()
  } catch {}
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export function visitorId() {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY)
    if (existing) return existing
    const id = randomId()
    window.localStorage.setItem(VISITOR_KEY, id)
    return id
  } catch {
    return randomId() // almacenamiento bloqueado: id solo para esta visita
  }
}

/** No medir: «Do Not Track», robots de pruebas o la web abierta en local */
export function shouldSkip() {
  try {
    const nav = navigator as Navigator & { msDoNotTrack?: string }
    if (nav.doNotTrack === "1" || nav.msDoNotTrack === "1") return true
    if (nav.webdriver) return true
    const host = window.location.hostname
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".local")) return true
  } catch {
    return true
  }
  return false
}

export type FormEvent = "abierto" | "empezado" | "paso" | "enviado" | "cerrado"

/** Apunta un evento del formulario «Pide tu coche» (nunca falla ni bloquea) */
export function trackFormEvent(session: string, event: FormEvent, step?: number | null, source?: string | null) {
  if (shouldSkip()) return
  const payload = { visitor_id: visitorId(), session_id: session, event_name: event, step_number: step ?? null, source_name: source ?? null }
  import("@/lib/supabase")
    .then(({ supabase }) => supabase.rpc("track_form_event", payload))
    .then(() => undefined, () => undefined)
    .catch(() => undefined)
}
