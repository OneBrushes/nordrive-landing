"use client"

// Formulario «Pide tu coche» a pantalla completa, una pregunta cada vez (como el de Tally al que sustituye).
// Las respuestas llegan a la app de NorDrive (pestaña «Solicitudes») con aviso al móvil.
import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, Check, CheckCircle2, CornerDownLeft, Loader2, Timer, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DONE, INTRO, STEPS, enviarPideTuCoche, stepError } from "@/lib/pide-tu-coche"

const STORAGE_KEY = "nordrive-pide-tu-coche"
const LETTERS = "ABCDEFGHIJ"

export function CarRequestModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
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
    go(n)
  }

  const choose = (option: string) => {
    setValue(option)
    // Como en Tally: al elegir pasa sola a la siguiente (en la última hay que aceptar y enviar)
    if (!isLast) setTimeout(() => next(option), 260)
  }

  const close = () => {
    onClose()
    if (step >= n) { setStep(-1); setAnswers({}); setAcepta(false) }
  }

  // Teclado: letras para elegir opción, Esc para cerrar
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close()
      if (current?.kind === "choice" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const i = LETTERS.indexOf(e.key.toUpperCase())
        if (i >= 0 && current.options && i < current.options.length) choose(current.options[i])
        else if (e.key === "Enter" && value) next()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const progress = step < 0 ? 0 : Math.min(100, Math.round((Math.min(step, n) / n) * 100))
  const inputCls = "w-full border-0 border-b-2 border-border bg-transparent px-0 py-3 text-xl md:text-2xl text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary transition-colors"

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex flex-col bg-background"
          role="dialog" aria-modal="true" aria-label={INTRO.title}
        >
          {/* Barra de progreso y botones */}
          <div className="h-1 w-full bg-muted">
            <motion.div className="h-full bg-primary" animate={{ width: `${progress}%` }} transition={{ duration: 0.35 }} />
          </div>
          <div className="flex items-center justify-between px-4 py-3 md:px-8">
            {step > 0 && step < n ? (
              <button onClick={() => go(step - 1)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Atrás
              </button>
            ) : <span />}
            {current && <span className="text-sm text-muted-foreground tabular-nums">{step + 1} / {n}</span>}
            <button onClick={close} aria-label="Cerrar formulario" className="rounded-full p-2.5 hover:bg-muted">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-1 items-start justify-center overflow-y-auto px-5 pb-10 pt-4 md:items-center md:px-8">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={step}
                custom={dir}
                initial={{ opacity: 0, y: dir * 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: dir * -24 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full max-w-2xl"
              >
                {step === -1 && (
                  <div className="space-y-6">
                    <h2 className="text-3xl md:text-4xl font-bold text-foreground text-balance">{INTRO.title}</h2>
                    <div className="space-y-3 text-lg text-muted-foreground">{INTRO.text.map(t => <p key={t}>{t}</p>)}</div>
                    <p className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Timer className="h-4 w-4" /> {INTRO.duration}</p>
                    <div><Button size="lg" onClick={() => go(0)} className="rounded-xl px-8 text-base">Empezar</Button></div>
                  </div>
                )}

                {current && (
                  <form onSubmit={e => { e.preventDefault(); next() }} className="space-y-6" noValidate>
                    <h2 className="text-2xl md:text-3xl font-bold leading-snug text-foreground text-balance">
                      {current.title} <span className="text-primary">*</span>
                    </h2>
                    {current.help && <div className="space-y-2 text-base text-muted-foreground">{current.help.map(t => <p key={t}>{t}</p>)}</div>}

                    {current.kind === "choice" ? (
                      <div className="grid gap-2.5" role="radiogroup" aria-label={current.title}>
                        {current.options!.map((o, i) => {
                          const selected = value === o
                          return (
                            <button type="button" key={o} role="radio" aria-checked={selected} onClick={() => choose(o)}
                              className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-base md:text-lg transition-all ${selected ? "border-primary bg-primary/10" : "border-border hover:border-primary/50 hover:bg-muted/50"}`}>
                              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>
                                {selected ? <Check className="h-4 w-4" /> : LETTERS[i]}
                              </span>
                              <span className="text-foreground">{o}</span>
                            </button>
                          )
                        })}
                      </div>
                    ) : current.kind === "textarea" ? (
                      <textarea ref={inputRef} autoFocus rows={4} value={value} placeholder={current.placeholder} onChange={e => setValue(e.target.value)}
                        className={`${inputCls} resize-none text-lg md:text-xl`} />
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
                      <label className="flex items-start gap-3 text-sm text-muted-foreground">
                        <input type="checkbox" checked={acepta} onChange={e => { setAcepta(e.target.checked); setError(null) }} className="mt-0.5 h-5 w-5 accent-primary" />
                        <span>Acepto que NorDrive use estos datos para estudiar mi solicitud y contactarme por WhatsApp, teléfono o email.</span>
                      </label>
                    )}

                    {error && <p className="text-sm font-medium text-destructive" role="alert">{error}</p>}

                    {(current.kind !== "choice" || isLast) && (
                      <div className="flex items-center gap-3">
                        <Button type="submit" size="lg" disabled={sending} className="rounded-xl px-6 text-base">
                          {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Enviando…</> : isLast ? "Enviar" : "Aceptar"}
                        </Button>
                        {!isLast && current.kind !== "textarea" && (
                          <span className="hidden items-center gap-1 text-xs text-muted-foreground md:inline-flex">pulsa <b>Intro</b> <CornerDownLeft className="h-3 w-3" /></span>
                        )}
                      </div>
                    )}
                  </form>
                )}

                {step >= n && (
                  <div className="space-y-5 text-center">
                    <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
                    <h2 className="text-3xl md:text-4xl font-bold text-foreground">{DONE.title}</h2>
                    <div className="mx-auto max-w-xl space-y-3 text-lg text-muted-foreground">{DONE.text.map(t => <p key={t}>{t}</p>)}</div>
                    <Button size="lg" variant="outline" onClick={close} className="rounded-xl">Volver a la web</Button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
