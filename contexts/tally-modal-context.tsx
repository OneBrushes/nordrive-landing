"use client"

import { createContext, useContext, useState, ReactNode } from "react"
// El formulario «Pide tu coche» ya es de la web (antes era un iframe de Tally); el nombre del contexto se mantiene
import { CarRequestModal } from "@/components/car-request-modal"

interface TallyModalContextType {
  /** source: desde qué botón se abre (para las estadísticas del formulario) */
  openModal: (source?: string) => void
  closeModal: () => void
}

const TallyModalContext = createContext<TallyModalContextType | undefined>(undefined)

export function TallyModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [source, setSource] = useState<string | undefined>()

  const openModal = (from?: string) => { setSource(typeof from === "string" ? from : undefined); setIsOpen(true) }
  const closeModal = () => setIsOpen(false)

  return (
    <TallyModalContext.Provider value={{ openModal, closeModal }}>
      {children}
      <CarRequestModal isOpen={isOpen} onClose={closeModal} source={source} />
    </TallyModalContext.Provider>
  )
}

export function useTallyModal() {
  const context = useContext(TallyModalContext)
  if (!context) {
    throw new Error("useTallyModal must be used within TallyModalProvider")
  }
  return context
}

