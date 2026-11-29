import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { BenefitsSection } from "@/components/benefits-section"
import { ProcessSection } from "@/components/process-section"
import { ComparadorSection } from "@/components/comparador-section"
// import { SuccessStoriesSection } from "@/components/success-stories-section"
import { LeadFormSection } from "@/components/lead-form-section"
import { TestimonialsSection } from "@/components/testimonials-section"
import { TeamSection } from "@/components/team-section"
// import { PartnersSection } from "@/components/partners-section"
import { Footer } from "@/components/footer"
import { StickyCarCTA } from "@/components/sticky-car-cta"
import { getResenasBuild } from "@/lib/resenas"

export default async function Home() {
  // Reseñas editadas en la app: salen ya en el HTML de la portada
  const resenas = await getResenasBuild()
  return (
    <main className="min-h-screen">
      <Navbar />
      <HeroSection />
      <BenefitsSection />
      <ProcessSection />
      <ComparadorSection />
      {/* <SuccessStoriesSection /> */}
      <LeadFormSection />
      <TestimonialsSection initial={resenas} />
      <TeamSection />
      {/* <PartnersSection /> */}
      <Footer />
      <StickyCarCTA />
    </main>
  )
}
