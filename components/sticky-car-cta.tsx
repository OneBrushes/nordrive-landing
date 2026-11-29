"use client"
import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useTallyModal } from "@/contexts/tally-modal-context"

function isInViewport(selector: string) {
  const el = document.getElementById(selector)
  if (!el) return false
  const rect = el.getBoundingClientRect()
  return rect.top < window.innerHeight && rect.bottom > 120
}

/** Coche de perfil (estilo coupé/berlina deportiva): carrocería, ventanillas, faros y ruedas con llanta */
function CarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 32" className={className} aria-hidden="true">
      {/* Carrocería con los pasos de rueda recortados */}
      <path
        fill="currentColor"
        d="M4 21.6c0-2.3 1.4-3.9 3.6-4.4l8.1-1.8 6.7-6.1c1.5-1.4 3.5-2.1 5.6-2.1h11.4c2.2 0 4.3.9 5.8 2.5l4.6 4.9 6.2 1.3c2.6.6 4.4 2.8 4.4 5.4v2.6c0 1.1-.9 2-2 2h-3.1a6.4 6.4 0 0 0-12.6 0H23.9a6.4 6.4 0 0 0-12.6 0H6c-1.1 0-2-.9-2-2z"
      />
      {/* Ventanillas */}
      <path fill="var(--primary)" opacity=".9" d="M24.6 10.9c1-.9 2.2-1.3 3.5-1.3h4.6v6H18.9z" />
      <path fill="var(--primary)" opacity=".9" d="M35.2 9.6h4.6c1.4 0 2.7.6 3.6 1.6l4 4.4H35.2z" />
      {/* Faro y piloto */}
      <path fill="var(--primary)" opacity=".55" d="M56.4 18.4l3.2.7c.4.1.6.5.5.9l-.2.6c-.1.3-.4.5-.8.4l-2.9-.6c-.4-.1-.6-.4-.6-.8 0-.8.3-1.3.8-1.2z" />
      <rect x="5.4" y="18.6" width="2.6" height="1.6" rx=".8" fill="var(--primary)" opacity=".55" />
      {/* Ruedas: neumático, llanta y buje */}
      {[17.6, 46.6].map(cx => (
        <g key={cx}>
          <circle cx={cx} cy="24.4" r="5.2" fill="currentColor" />
          <circle cx={cx} cy="24.4" r="3" fill="var(--primary)" />
          <circle cx={cx} cy="24.4" r="1.2" fill="currentColor" />
        </g>
      ))}
    </svg>
  )
}

export function StickyCarCTA() {
  const [show, setShow] = useState(false)
  const { openModal } = useTallyModal()

  useEffect(() => {
    const handle = () => setShow(!isInViewport("hero-section") && !isInViewport("formulario"))
    handle()
    window.addEventListener("scroll", handle, { passive: true })
    window.addEventListener("resize", handle, { passive: true })
    return () => {
      window.removeEventListener("scroll", handle)
      window.removeEventListener("resize", handle)
    }
  }, [])

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          key="carcta"
          type="button"
          initial={{ opacity: 0, y: 120 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 120 }}
          transition={{ duration: 0.4, type: "spring", bounce: 0.26 }}
          onClick={e => { e.preventDefault(); openModal("Botón flotante") }}
          aria-label="Pide tu coche: abrir el formulario"
          className="group fixed bottom-6 right-5 z-50 flex h-16 items-center gap-0 overflow-hidden rounded-full bg-primary pl-2.5 pr-2.5 text-primary-foreground shadow-[0_8px_30px_-6px_rgba(0,0,0,0.45)] transition-all duration-300 hover:gap-2.5 hover:pr-5 hover:shadow-[0_12px_36px_-6px_rgba(0,0,0,0.55)] focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 md:bottom-10 md:right-10"
        >
          {/* Halo suave para llamar la atención sin molestar */}
          <span className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-primary/40 animate-[ping_2.4s_cubic-bezier(0,0,0.2,1)_3]" />
          <CarIcon className="relative h-[1.375rem] w-11 shrink-0 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:scale-105" />
          <span className="relative max-w-0 whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-300 group-hover:max-w-[8rem] group-hover:opacity-100">
            Pide tu coche
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
