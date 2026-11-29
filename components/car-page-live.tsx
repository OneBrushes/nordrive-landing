"use client"

// Página fija de un coche: muestra los datos con los que se generó la web y, al abrirla, comprueba en directo si sigue
// a la venta (y si ha cambiado el precio o la descripción). Si ya se vendió, lo dice y quita el formulario.
import { useEffect, useState } from "react"
import { CarDetail } from "@/components/car-detail-dialog"
import { fetchCochesVenta, type CocheVenta } from "@/lib/coches"

export function CarPageLive({ car }: { car: CocheVenta }) {
  const [current, setCurrent] = useState(car)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchCochesVenta(ctrl.signal)
      .then(list => {
        const live = list.find(c => c.id === car.id)
        if (live) setCurrent(live)
        else setUnavailable(true)
      })
      .catch(() => { /* sin conexión con la API: se queda con los datos de la página */ })
    return () => ctrl.abort()
  }, [car.id])

  return <CarDetail car={current} variant="page" unavailable={unavailable} />
}
