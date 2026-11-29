import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { CarPageLive } from "@/components/car-page-live"
import {
  cocheJsonLd, cocheMetaDescription, cocheUrl, formatEuros, getCocheBySlug, getCochesSlugs, PLACEHOLDER_COCHE, SITE_URL,
} from "@/lib/coches"
import { withBasePath } from "@/lib/utils"

// Una página fija por coche publicado al generar la web (exportación estática)
export const dynamicParams = false

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getCochesSlugs()).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const car = await getCocheBySlug(slug)
  if (!car) return slug === PLACEHOLDER_COCHE ? { title: "Coches en venta | NorDrive", robots: { index: false, follow: true } } : {}
  const title = `${car.titulo}${car.anio ? ` (${car.anio})` : ""}${car.precio != null ? ` · ${formatEuros(car.precio)}` : ""} | NorDrive`
  const description = cocheMetaDescription(car)
  const url = cocheUrl(car)
  const images = car.fotos.slice(0, 1).map(src => ({ url: /^https?:/.test(src) ? src : `${SITE_URL}${src}`, alt: car.titulo }))
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "es_ES", siteName: "NorDrive", url, title, description, images },
    twitter: { card: images.length ? "summary_large_image" : "summary", title, description, images: images.map(i => i.url) },
  }
}

export default async function CochePage({ params }: Props) {
  const { slug } = await params
  const car = await getCocheBySlug(slug)
  if (!car && slug !== PLACEHOLDER_COCHE) notFound()

  return (
    <main className="min-h-screen pt-20 md:pt-24">
      <Navbar />
      <div className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
        <nav aria-label="Migas de pan" className="mb-4 flex min-w-0 items-center gap-1 whitespace-nowrap text-sm text-muted-foreground">
          <a href={withBasePath("/")} className="hover:text-foreground">Inicio</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href={withBasePath("/coches/")} className="hover:text-foreground">Coches en venta</a>
          {car && (<><ChevronRight className="h-3.5 w-3.5" /><span className="min-w-0 truncate text-foreground">{car.titulo}</span></>)}
        </nav>
        {car ? (
          <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(cocheJsonLd(car)).replace(/</g, "\\u003c") }} />
            <CarPageLive car={car} />
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <h1 className="text-2xl font-bold text-foreground">Ahora mismo no tenemos coches en venta</h1>
            <p className="mt-2 text-muted-foreground">Te buscamos el que quieres en Alemania y te lo traemos matriculado.</p>
            <a href={withBasePath("/coches/")} className="mt-4 inline-block font-medium text-primary hover:underline">Ver coches en venta</a>
          </div>
        )}
      </div>
      <Footer />
    </main>
  )
}
