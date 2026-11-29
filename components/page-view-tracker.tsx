"use client"

// Contador de visitas propio y respetuoso con la privacidad: sin cookies, solo un id aleatorio en
// localStorage, la ruta y el referrer. Se registra con la función track_page_view de Supabase.
import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { shouldSkip, visitorId } from "@/lib/tracking"

export function PageViewTracker() {
  const pathname = usePathname()
  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return
    lastPath.current = pathname
    if (shouldSkip()) return

    const payload = {
      page_path: pathname, // usePathname() ya viene sin el basePath
      visitor_id: visitorId(),
      referrer: document.referrer || null,
    }

    // carga perezosa: supabase-js no entra en el JS inicial de la página
    import("@/lib/supabase")
      .then(({ supabase }) => supabase.rpc("track_page_view", payload))
      .then(
        () => undefined,
        () => undefined,
      )
      .catch(() => undefined)
  }, [pathname])

  return null
}
