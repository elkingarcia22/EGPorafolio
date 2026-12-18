'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ToneSection } from '@/components/ui/tone-section'
import { TransitionLink, onPageReveal } from '@/components/transition/page-transition'
import { gsap } from '@/lib/motion'
import { useA11y } from '@/lib/a11y'
import { useLocale } from '@/lib/i18n'
import { THEMA_CASE } from '@/lib/content/cases/barberlytics/thema-case'
import { HeroRibbon } from './hero-ribbon'
import { CaseMeta } from '@/components/case/case-meta'
import { VahoMark } from './vaho/vaho-logo'
import { SmokeMark } from './vaho/smoke-mark'

/**
 * Las fases de la entrada de Vaho: `wait` hasta que se va la carga · `smoke` el humo cuaja en la V
 * en el centro · `name` la V hace sitio y sale «vaho» · `done` llegan la frase, los datos y la cinta.
 */
type IntroPhase = 'wait' | 'smoke' | 'name' | 'done'

/** Lo que tarda en salir el nombre antes de que entre lo demás. */
const NAME_MS = 750
/** Pase lo que pase (pestaña en segundo plano, WebGL colgado), la portada no se queda a medias. */
const SAFETY_MS = 6000

/** Portada: la marca Vaho entra como en su documentación; debajo, la frase, los datos y la cinta. */
export function ThemaHero() {
  const { t } = useLocale()
  const { reducedMotion } = useA11y()
  const ref = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  const [inView, setInView] = useState(true)
  const [state, setState] = useState<IntroPhase>('wait')
  const phase: IntroPhase = reducedMotion ? 'done' : state

  const onFormed = useCallback(() => setState((p) => (p === 'smoke' ? 'name' : p)), [])

  // Lo demás espera escondido a que termine la entrada.
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion) return
    const ctx = gsap.context(() => {
      gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 20 })
      gsap.set('[data-hero-stage]', { autoAlpha: 0, scale: 0.95, y: 30, filter: 'blur(12px)' })
    }, el)
    const cancel = onPageReveal(() => setState((p) => (p === 'wait' ? 'smoke' : p)))
    return () => {
      cancel()
      ctx.revert()
    }
  }, [reducedMotion])

  // Del nombre a «lo demás», con un tope por si el humo nunca avisa.
  useEffect(() => {
    if (phase === 'done' || phase === 'wait') return
    const timer = window.setTimeout(() => setState('done'), phase === 'name' ? NAME_MS : SAFETY_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion || phase !== 'done') return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06 }, 0)
        .to('[data-hero-stage]', { autoAlpha: 1, scale: 1, y: 0, filter: 'blur(0px)', duration: 1.4, clearProps: 'filter' }, 0.15)
    }, el)
    return () => ctx.kill()
  }, [phase, reducedMotion])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const title = t(THEMA_CASE.title)

  return (
    <ToneSection tone="dark" className="relative px-[var(--gutter)] pb-24 pt-32">
      <div ref={ref} data-intro={phase}>
        <div className="pointer-events-none absolute left-1/2 top-[30%] h-[44vw] max-h-[640px] w-[70vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(217,179,106,0.10),transparent)]" aria-hidden="true" />
        {(phase === 'smoke' || phase === 'name') && (
          <div className="vh-smoke pointer-events-none absolute inset-0" aria-hidden="true">
            <SmokeMark target={mark} onFormed={onFormed} />
          </div>
        )}

        <div className="relative mb-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-2" data-hero-fade>
          <TransitionLink href="/proyectos/barberlytics" transitionLabel="Barberlytics" className="mono-label opacity-60 hover:opacity-100">
            ← Barberlytics
          </TransitionLink>
          <span className="mono-label opacity-60">{THEMA_CASE.index} / 04 · {t(THEMA_CASE.eyebrow)}</span>
        </div>

        {/* Centro: la marca, la frase y la cinta. A un lado, los datos del proyecto en columna */}
        <div className="relative grid gap-12 lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_minmax(0,13rem)] lg:items-center">
          <CaseMeta
            className="order-last lg:order-first"
            items={THEMA_CASE.meta.map((m) => ({ label: t(m.label), value: t(m.value) }))}
            tools={THEMA_CASE.tools}
            fullClassName="grid-cols-1 gap-y-5 border-l border-fg/15 pl-5"
          />
          <div className="min-w-0">
            <div className="relative flex flex-col items-center text-center">
              <h1 className="vh-lockup flex items-center">
                <span className="sr-only">{title}</span>
                <span ref={mark} data-transition-target className="vh-mark">
                  <VahoMark className="h-full w-full" />
                </span>
                <span aria-hidden="true" className="vh-name font-semibold lowercase">
                  {title.toLowerCase()}
                </span>
              </h1>
              <p data-hero-fade className="mt-8 max-w-2xl text-balance text-lg leading-relaxed opacity-80">{t(THEMA_CASE.tagline)}</p>
            </div>

            <div data-hero-stage className="relative mt-16">
              <HeroRibbon running={inView} reducedMotion={reducedMotion} />
            </div>
          </div>
          <span aria-hidden="true" className="hidden lg:block" />
        </div>
      </div>
    </ToneSection>
  )
}
