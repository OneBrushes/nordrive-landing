import type { Metadata } from "next"
import { Navbar } from "@/components/navbar"
import { CarsSection } from "@/components/cars-section"
import { Footer } from "@/components/footer"
import { StickyCarCTA } from "@/components/sticky-car-cta"
import { cocheUrl, getCochesBuild, SITE_URL } from "@/lib/coches"

const TITLE = "Coches en venta importados de Alemania | NorDrive"
const DESCRIPTION = "Coches importados de Alemania, revisados y matriculados en España. Mira los que tenemos a la venta y pide información de cualquiera."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/coches/` },
  openGraph: { type: "website", locale: "es_ES", siteName: "NorDrive", url: `${SITE_URL}/coches/`, title: TITLE, description: DESCRIPTION },
}

export default async function CochesPage() {
  // Coches publicados al generar la web: salen ya en el HTML (Google los ve) y luego se actualizan en directo
  const coches = await getCochesBuild()
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Coches en venta · NorDrive",
    itemListElement: coches.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: cocheUrl(c), name: c.titulo })),
  }
  return (
    <main className="min-h-screen pt-20 md:pt-24">
      <Navbar />
      {coches.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }} />
      )}
      <CarsSection initial={coches} />
      <Footer />
      <StickyCarCTA />
    </main>
  )
}
