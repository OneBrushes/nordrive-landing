"use client"

import { createContext, useContext, useState, ReactNode } from "react"
// El formulario «Pide tu coche» ya es de la web (antes era un iframe de Tally); el nombre del contexto se mantiene
import { CarRequestModal } from "@/components/car-request-modal"

interface TallyModalContextType {
  openModal: () => void
  closeModal: () => void
}

const TallyModalContext = createContext<TallyModalContextType | undefined>(undefined)

export function TallyModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)

  const openModal = () => setIsOpen(true)
  const closeModal = () => setIsOpen(false)

  return (
    <TallyModalContext.Provider value={{ openModal, closeModal }}>
      {children}
      <CarRequestModal isOpen={isOpen} onClose={closeModal} />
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

