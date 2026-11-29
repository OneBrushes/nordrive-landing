"use client"

// Formulario «Pide tu coche» a pantalla completa, una pregunta cada vez (sustituye al de Tally).
// Ordenador: panel de marca a la izquierda (foto, garantías y pasos) y la pregunta a la derecha.
// Móvil: una columna con los botones Atrás / Siguiente fijos abajo.
// Las respuestas llegan a la app de NorDrive (pestaña «Solicitudes») con aviso al móvil.
import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, Loader2, MessageCircle, ShieldCheck, Timer, X } from "lucide-react"
import { DONE, INTRO, STEPS, enviarPideTuCoche, stepError } from "@/lib/pide-tu-coche"
import { withBasePath } from "@/lib/utils"
import { randomId, trackFormEvent } from "@/lib/tracking"

const STORAGE_KEY = "nordrive-pide-tu-coche"
const LETTERS = "ABCDEFGHIJ"
const PROMISES = [
  { icon: Timer, text: "Solo 2 minutos" },
  { icon: ShieldCheck, text: "Sin compromiso" },
  { icon: MessageCircle, text: "Te contactamos por WhatsApp" },
]
/** Pasos agrupados para el panel lateral */
const SECTIONS = [
  { label: "Tus datos", ids: ["nombre", "email", "region"] },
  { label: "Tu coche", ids: ["uso", "presupuesto", "coche_buscado", "plazo"] },
  { label: "Tus objetivos", ids: ["objetivo", "freno"] },
  { label: "Contacto", ids: ["telefono", "como_nos_conocio"] },
]

export function CarRequestModal({ isOpen, onClose, source }: { isOpen: boolean; onClose: () => void; source?: string }) {
  // -1 = portada · 0..n-1 = preguntas · n = enviado
  const [step, setStep] = useState(-1)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [acepta, setAcepta] = useState(false)
  const [empresa, setEmpresa] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [dir, setDir] = useState(1)
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const n = STEPS.length
  const current = step >= 0 && step < n ? STEPS[step] : null
  const value = current ? answers[current.id] ?? "" : ""
  const isLast = step === n - 1
  const done = step >= n

  // Estadísticas (anónimas): una «sesión» por cada vez que se abre el formulario
  const session = useRef("")
  const tracked = useRef(new Set<string>())
  useEffect(() => {
    if (!isOpen) return
    session.current = randomId()
    tracked.current = new Set()
    trackFormEvent(session.current, "abierto", null, `${source ?? "Otro"} · ${window.location.pathname}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])
  useEffect(() => {
    if (!isOpen || step < 0 || step >= n || !session.current) return
    if (!tracked.current.has("empezado")) { tracked.current.add("empezado"); trackFormEvent(session.current, "empezado") }
    const key = `paso-${step + 1}`
    if (!tracked.current.has(key)) { tracked.current.add(key); trackFormEvent(session.current, "paso", step + 1) }
  }, [isOpen, step, n])

  // Bloquear el scroll de la página y recuperar lo que ya había respondido (si cerró sin enviar)
  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = "hidden"
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null")
      if (saved?.answers && step < n) { setAnswers(saved.answers); if (typeof saved.step === "number" && step === -1) setStep(saved.step) }
    } catch { /* sin almacenamiento */ }
    return () => { document.body.style.overflow = "" }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  useEffect(() => {
    if (step < 0 || step >= n) return
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, step })) } catch { /* sin almacenamiento */ }
  }, [answers, step, n])

  useEffect(() => { setError(null); const t = setTimeout(() => inputRef.current?.focus(), 320); return () => clearTimeout(t) }, [step])

  const go = (to: number) => { setDir(to > step ? 1 : -1); setStep(to) }
  const setValue = (v: string) => { if (current) setAnswers(a => ({ ...a, [current.id]: v })); setError(null) }

  const next = async (override?: string) => {
    if (!current) return go(0)
    const v = override ?? value
    const problem = stepError(current, v)
    if (problem) { setError(problem); return }
    if (!isLast) return go(step + 1)
    if (!acepta) { setError("Tienes que aceptar que usemos tus datos para contactarte"); return }
    setSending(true)
    const r = await enviarPideTuCoche({ ...answers, [current.id]: v }, { acepta, empresa })
    setSending(false)
    if (!r.ok) { setError(r.error ?? "No se ha podido enviar"); return }
    try { sessionStorage.removeItem(STORAGE_KEY) } catch { /* sin almacenamiento */ }
    trackFormEvent(session.current, "enviado", n)
    go(n)
  }

  const choose = (option: string) => {
    setValue(option)
    // Como en Tally: al elegir pasa sola a la siguiente (en la última hay que aceptar y enviar)
    if (!isLast) setTimeout(() => next(option), 280)
  }

  const close = () => {
    if (!done && session.current) trackFormEvent(session.current, "cerrado", step < 0 ? 0 : step + 1)
    onClose()
    if (done) { setStep(-1); setAnswers({}); setAcepta(false) }
  }

  // Teclado: letras para elegir opción, Intro para seguir, Esc para cerrar
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close()
      if (step === -1 && e.key === "Enter") return go(0)
      if (current?.kind === "choice" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const i = LETTERS.indexOf(e.key.toUpperCase())
        if (i >= 0 && current.options && i < current.options.length) choose(current.options[i])
        else if (e.key === "Enter" && value) next()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const progress = step < 0 ? 0 : done ? 100 : Math.round((step / n) * 100)
  const inputCls = "w-full border-0 border-b-2 border-border bg-transparent px-0 py-3 text-xl md:text-2xl text-foreground outline-none placeholder:text-muted-foreground/45 focus:border-primary transition-colors"
  const showFooter = !!current && (current.kind !== "choice" || isLast || step > 0)

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex bg-background"
          role="dialog" aria-modal="true" aria-label={INTRO.title}
        >
          {/* Panel de marca (solo ordenador) */}
          <aside className="relative hidden w-[38%] max-w-[520px] shrink-0 overflow-hidden bg-neutral-950 text-white lg:flex lg:flex-col">
            <img src={withBasePath("/luxury-german-cars-bmw-mercedes-audi-showroom.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
            <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/70 via-neutral-950/40 to-neutral-950/95" />
            <div className="relative flex flex-1 flex-col justify-between p-10">
              <img src={withBasePath("/Logo.png")} alt="NorDrive" className="h-9 w-auto self-start brightness-0 invert" />
              <div className="space-y-8">
                <div className="space-y-3">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">Importación desde Alemania</p>
                  <h2 className="text-3xl font-bold leading-tight text-balance">Encontramos, negociamos y te traemos tu coche matriculado.</h2>
                </div>
                <ul className="space-y-3">
                  {PROMISES.map(p => (
                    <li key={p.text} className="flex items-center gap-3 text-white/85">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><p.icon className="h-4 w-4" /></span>
                      {p.text}
                    </li>
                  ))}
                </ul>
                {/* Pasos del formulario */}
                <ol className="space-y-2 border-t border-white/15 pt-6 text-sm">
                  {SECTIONS.map((s, i) => {
                    const first = STEPS.findIndex(x => x.id === s.ids[0])
                    const last = STEPS.findIndex(x => x.id === s.ids[s.ids.length - 1])
                    const state = done || step > last ? "done" : step >= first ? "now" : "next"
                    return (
                      <li key={s.label} className={`flex items-center gap-3 ${state === "next" ? "text-white/45" : "text-white"}`}>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${state === "done" ? "bg-white text-neutral-950" : state === "now" ? "border-2 border-white" : "border border-white/30"}`}>
                          {state === "done" ? <Check className="h-3.5 w-3.5" /> : i + 1}
                        </span>
                        {s.label}
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
          </aside>

          {/* Formulario */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="relative flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3 md:px-8">
              <img src={withBasePath("/Logo.png")} alt="NorDrive" className="h-7 w-auto lg:invisible" />
              {current && <span className="text-sm text-muted-foreground tabular-nums">{step + 1} de {n}</span>}
              <button onClick={close} aria-label="Cerrar formulario" className="rounded-full p-2.5 transition-colors hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
              <div className="absolute inset-x-0 -bottom-px h-[3px] bg-transparent">
                <motion.div className="h-full rounded-r-full bg-primary" animate={{ width: `${progress}%` }} transition={{ duration: 0.4, ease: "easeOut" }} />
              </div>
            </header>

            <div className="flex flex-1 items-start justify-center overflow-y-auto px-5 pb-8 pt-8 md:items-center md:px-12">
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div
                  key={step}
                  custom={dir}
                  initial={{ opacity: 0, y: dir * 28 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: dir * -28 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="w-full max-w-xl"
                >
                  {step === -1 && (
                    <div className="space-y-7">
                      <h2 className="text-3xl md:text-4xl font-bold leading-tight text-foreground text-balance">{INTRO.title}</h2>
                      <div className="space-y-3 text-lg leading-relaxed text-muted-foreground">{INTRO.text.map(t => <p key={t}>{t}</p>)}</div>
                      <div className="flex flex-wrap gap-2">
                        {PROMISES.map(p => (
                          <span key={p.text} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-foreground/80">
                            <p.icon className="h-4 w-4" /> {p.text}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => go(0)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]">
                          Empezar <ArrowRight className="h-4 w-4" />
                        </button>
                        <span className="hidden items-center gap-1 text-xs text-muted-foreground md:inline-flex">o pulsa <b>Intro</b> <CornerDownLeft className="h-3 w-3" /></span>
                      </div>
                    </div>
                  )}

                  {current && (
                    <form id="pide-tu-coche-form" onSubmit={e => { e.preventDefault(); next() }} className="space-y-6" noValidate>
                      <div className="space-y-3">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                          <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary px-1.5 text-xs font-bold text-primary-foreground">{step + 1}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                          {SECTIONS.find(s => s.ids.includes(current.id))?.label}
                        </p>
                        <h2 className="text-2xl md:text-[2rem] font-bold leading-snug text-foreground text-balance">
                          {current.title}<span className="text-muted-foreground/60"> *</span>
                        </h2>
                      </div>
                      {current.help && (
                        <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-[0.95rem] leading-relaxed text-muted-foreground">
                          {current.help.map(t => <p key={t}>{t}</p>)}
                        </div>
                      )}

                      {current.kind === "choice" ? (
                        <div className="grid gap-2.5" role="radiogroup" aria-label={current.title}>
                          {current.options!.map((o, i) => {
                            const selected = value === o
                            return (
                              <button type="button" key={o} role="radio" aria-checked={selected} onClick={() => choose(o)}
                                className={`group flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-base md:text-lg transition-all ${selected ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-border bg-card hover:-translate-y-px hover:border-foreground/30 hover:shadow-sm"}`}>
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold transition-colors ${selected ? "bg-primary-foreground text-primary" : "border border-border text-muted-foreground group-hover:border-foreground/40"}`}>
                                  {selected ? <Check className="h-4 w-4" /> : LETTERS[i]}
                                </span>
                                <span>{o}</span>
                              </button>
                            )
                          })}
                        </div>
                      ) : current.kind === "textarea" ? (
                        <textarea ref={inputRef} autoFocus rows={4} value={value} placeholder={current.placeholder} onChange={e => setValue(e.target.value)}
                          className="w-full resize-none rounded-xl border border-border bg-card px-4 py-3 text-base md:text-lg text-foreground outline-none placeholder:text-muted-foreground/45 focus:border-primary focus:ring-2 focus:ring-primary/20" />
                      ) : (
                        <input ref={inputRef} autoFocus value={value} placeholder={current.placeholder} onChange={e => setValue(e.target.value)}
                          type={current.kind === "email" ? "email" : current.kind === "tel" ? "tel" : "text"}
                          inputMode={current.kind === "tel" ? "tel" : current.kind === "email" ? "email" : undefined}
                          autoComplete={current.autoComplete} className={inputCls} />
                      )}

                      {/* Campo trampa para robots: invisible para las personas */}
                      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={empresa} onChange={e => setEmpresa(e.target.value)}
                        className="absolute -left-[9999px] h-0 w-0 opacity-0" />

                      {isLast && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3.5 text-sm text-muted-foreground">
                          <input type="checkbox" checked={acepta} onChange={e => { setAcepta(e.target.checked); setError(null) }} className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
                          <span>Acepto que NorDrive use estos datos para estudiar mi solicitud y contactarme por WhatsApp, teléfono o email.</span>
                        </label>
                      )}

                      {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">{error}</p>}
                    </form>
                  )}

                  {done && (
                    <div className="space-y-6 text-center">
                      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.45, duration: 0.6 }}
                        className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl">
                        <Check className="h-10 w-10" strokeWidth={3} />
                      </motion.div>
                      <h2 className="text-3xl md:text-4xl font-bold text-foreground">{DONE.title}</h2>
                      <div className="mx-auto max-w-lg space-y-3 text-lg leading-relaxed text-muted-foreground">{DONE.text.map(t => <p key={t}>{t}</p>)}</div>
                      <button onClick={close} className="rounded-xl border border-border px-6 py-3 font-medium transition-colors hover:bg-muted">Volver a la web</button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Botones (fijos abajo, a mano del pulgar en el móvil) */}
            {showFooter && (
              <footer className="flex items-center justify-between gap-3 border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur md:px-8"
                style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
                <button type="button" onClick={() => go(step - 1)} disabled={step <= 0}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:invisible">
                  <ArrowLeft className="h-4 w-4" /> Atrás
                </button>
                {(current!.kind !== "choice" || isLast || value) && (
                  <div className="flex items-center gap-3">
                    {!isLast && current!.kind !== "textarea" && (
                      <span className="hidden items-center gap-1 text-xs text-muted-foreground md:inline-flex">pulsa <b>Intro</b> <CornerDownLeft className="h-3 w-3" /></span>
                    )}
                    <button type="submit" form="pide-tu-coche-form" disabled={sending}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70">
                      {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Enviando…</> : isLast ? <>Enviar solicitud <Check className="h-4 w-4" /></> : <>Siguiente <ArrowRight className="h-4 w-4" /></>}
                    </button>
                  </div>
                )}
              </footer>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
