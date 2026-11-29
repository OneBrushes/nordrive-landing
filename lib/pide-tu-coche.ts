// Formulario «Pide tu coche» (sustituye al de Tally). Las respuestas llegan a la app de NorDrive, pestaña «Solicitudes».
// Las claves (id) son las columnas de solicitudes_importacion: no las cambies sin cambiar también la app.
import { NORDRIVE_API } from "@/lib/coches"

export type StepKind = "text" | "email" | "tel" | "textarea" | "choice"

export interface Step {
  id: "nombre" | "email" | "region" | "uso" | "presupuesto" | "coche_buscado" | "plazo" | "objetivo" | "freno" | "telefono" | "como_nos_conocio"
  kind: StepKind
  title: string
  help?: string[]
  placeholder?: string
  options?: string[]
  autoComplete?: string
}

export const INTRO = {
  title: "Bienvenido al formulario oficial de NorDrive",
  text: [
    "Importar un coche desde Alemania es un proceso serio, que requiere compromiso y claridad desde el inicio.",
    "Por eso, antes de poder trabajar contigo necesitamos que respondas estas preguntas con el máximo detalle.",
    "Al finalizar, revisaremos tu caso personalmente para confirmar si podemos ayudarte.",
  ],
  duration: "Dura 2 minutos",
}

export const STEPS: Step[] = [
  { id: "nombre", kind: "text", title: "Nombre y Apellidos", placeholder: "Juan López", autoComplete: "name" },
  { id: "email", kind: "email", title: "Correo Electrónico", placeholder: "micorreo@gmail.com", autoComplete: "email" },
  { id: "region", kind: "choice", title: "¿De dónde eres?", options: ["Península", "Islas Baleares", "Islas Canarias", "Fuera de España"] },
  {
    id: "uso", kind: "choice", title: "¿Lo quieres para uso personal, para alquilar o revender?",
    options: ["Uso Personal", "Revender", "Ponerlo en alquiler por días en España", "Usarlo un tiempo y luego venderlo"],
  },
  {
    id: "presupuesto", kind: "choice", title: "¿Qué presupuesto TOTAL tienes?",
    help: ["\"TOTAL\" se refiere a \"con todos los gastos incluidos\"."],
    options: ["Menos de 10.000€", "Entre 10.000€ y 20.000€", "Entre 20.000€ y 30.000€", "Entre 30.000€ y 40.000€", "Entre 40.000€ y 50.000€", "Entre 50.000€ y 60.000€", "Entre 60.000€ y 100.000€", "Más de 100.000€"],
  },
  {
    id: "coche_buscado", kind: "textarea", title: "Marca o Modelo",
    help: [
      "Si buscas un coche para uso personal, es importante que nos indiques al menos una referencia clara: marca, modelo, año y kilómetros aproximados.",
      "⚠️ Nuestro servicio no consiste en enviar catálogos, sino en encontrar y negociar la mejor unidad para ti dentro de lo que realmente buscas.",
      "Si aún no tienes una decisión cerrada, dinos al menos qué opciones estás considerando (ejemplo: SUV familiar, compacto deportivo, híbrido...).",
      "👉 Cuanto más clara sea tu respuesta, mejor podremos ayudarte.",
    ],
    placeholder: "BMW Serie 1 118d del año 2017. Pintura negra con todos los extras e interior blanco...",
  },
  {
    id: "plazo", kind: "choice", title: "¿Cuándo quieres tener tu coche en España?",
    options: ["Lo antes posible", "En menos de 1 Mes", "En 1-2 Meses", "En 3-4 Meses", "Más de 4 Meses Vista", "Solo estoy mirando, sin fecha definida"],
  },
  {
    id: "objetivo", kind: "choice", title: "¿Qué te gustaría conseguir con la importación?",
    options: ["Ahorrar dinero en la compra de mi próximo coche", "Aprender a importar para hacerlo yo mismo", "Ganar un beneficio con la reventa del coche", "Otro"],
  },
  { id: "freno", kind: "textarea", title: "¿Hay algo que te frena ahora mismo para dar el paso?", placeholder: "No he tenido tiempo..." },
  {
    id: "telefono", kind: "tel", title: "Déjanos tu número para que podamos revisar tu solicitud y ponernos en contacto contigo de forma personalizada",
    placeholder: "+34 612 345 678", autoComplete: "tel",
  },
  { id: "como_nos_conocio", kind: "choice", title: "¿Dónde nos conociste?", options: ["Instagram", "Tiktok", "Youtube", "Por recomendación", "IA (ChatGPT, Perplexity...)", "Otros"] },
]

export const DONE = {
  title: "¡Formulario recibido!",
  text: [
    "Nuestro equipo revisará tu solicitud en detalle y, si cumples con los requisitos, te contactaremos personalmente por WhatsApp en las próximas horas.",
    "👉 Ten en cuenta: recibimos muchas solicitudes cada semana y solo trabajamos con un número limitado de clientes. Asegúrate de estar atento a tu móvil.",
  ],
}

/** Error de la respuesta, o null si es válida (la API vuelve a comprobarlo todo) */
export function stepError(step: Step, value: string): string | null {
  const v = value.trim()
  if (!v) return step.kind === "choice" ? "Elige una opción" : "Este campo es obligatorio"
  if (step.kind === "text" && v.length < 2) return "Escribe tu nombre y apellidos"
  if (step.kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "El correo electrónico no parece correcto"
  if (step.kind === "tel" && v.replace(/\D/g, "").length < 9) return "Escribe tu número completo"
  return null
}

export async function enviarPideTuCoche(answers: Record<string, string>, extra: { acepta: boolean; empresa: string }): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${NORDRIVE_API}/api/web/pide-tu-coche`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...answers, ...extra }),
    })
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || "No se ha podido enviar. Inténtalo de nuevo." }
  } catch {
    return { ok: false, error: "Sin conexión. Inténtalo de nuevo." }
  }
}
