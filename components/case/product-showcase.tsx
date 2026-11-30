'use client'

import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, scrollToTarget } from '@/lib/motion'
import { useA11y } from '@/lib/a11y'
import { useLocale } from '@/lib/i18n'
import { onPageReveal } from '@/components/transition/page-transition'
import { SectionLabel } from '@/components/ui/section-label'
import type { Showcase } from '@/lib/content/showcases'
import { useNarrow } from './kit/use-narrow'
import { SHOWCASE_STAGES } from './showcase/stages'

/** El primer capítulo de cada caso */
const FIRST_CHAPTER = '#puntos'
/**
 * La entrada en cascada: la portada del caso, luego la etiqueta «El producto», el producto y al
 * final el botón. Lo que tarda la portada en armarse tras la carga, cuándo entra el producto tras
 * la etiqueta y el botón tras él (s).
 */
const COVER_SETTLE_S = 1.6
const STAGE_AFTER_LABEL_S = 0.5
const CTA_AFTER_STAGE_S = 0.6
/** Cómo llega la etiqueta: sube un poco */
const LABEL_FROM = { autoAlpha: 0, y: 16 }
/** Cómo llega el producto: desde abajo, un poco más chico y desenfocado */
const STAGE_FROM = { autoAlpha: 0, y: 70, scale: 0.96, filter: 'blur(10px)' }

interface ProductShowcaseProps {
  showcase: Showcase
  /** La fibra que baja de la portada hasta el nodo de esta vitrina (ver SectionFiber) */
  fiberTo?: string
  /** La fibra que sale de debajo del botón de la invitación hacia «Los puntos» */
  fiberFrom?: string
}

/**
 * Vitrina del producto, justo después de la portada de cada caso: un nodo «00 · El producto» (al
 * que llega la fibra de la portada), el producto en uso con un diseño propio de cada caso, y el
 * botón «Conoce cómo se construyó» (de él sale la fibra hacia «Los puntos»).
 * Cada pantalla se amplía al tocarla.
 */
export function ProductShowcase({ showcase, fiberTo, fiberFrom }: ProductShowcaseProps) {
  const { t } = useLocale()
  const { reducedMotion } = useA11y()
  const narrow = useNarrow()
  const labelRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLDivElement>(null)
  const Stage = SHOWCASE_STAGES[showcase.variant]

  // En cascada: primero termina de armarse la portada, luego la etiqueta, el producto y el botón
  // (aunque lleguen a la vista a la vez, como en el teléfono o al volver a la página). Detrás de la
  // carga entre páginas no se arma nada: se cuenta desde que la carga se va. `end: 'max'`: entra
  // aunque se llegue de un salto más abajo.
  useEffect(() => {
    const label = labelRef.current
    const stage = stageRef.current
    const cta = ctaRef.current
    if (!label || !stage || !cta || reducedMotion) return
    const ctaItems = cta.querySelectorAll('[data-sc-reveal]')
    const now = () => performance.now() / 1000
    /** Desde cuándo puede empezar (la portada ya se armó); null mientras tapa la carga */
    let readyAt: number | null = null
    /** Cuándo entra la etiqueta (0: todavía no) */
    let labelAt = 0
    let labelSeen = false
    let ctaSeen = false
    const ctx = gsap.context(() => {
      gsap.set(label, LABEL_FROM)
      gsap.set(stage, STAGE_FROM)
      gsap.set(ctaItems, { autoAlpha: 0, y: 24 })
    }, stage)
    const playCta = () => {
      if (!ctaSeen || !labelAt) return
      ctaSeen = false
      const delay = Math.max(0, labelAt + STAGE_AFTER_LABEL_S + CTA_AFTER_STAGE_S - now())
      ctx.add(() => gsap.to(ctaItems, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, delay, ease: 'expo.out' }))
    }
    const playLabel = () => {
      if (!labelSeen || readyAt === null || labelAt) return
      labelAt = Math.max(now(), readyAt)
      const delay = labelAt - now()
      ctx.add(() => {
        gsap.to(label, { autoAlpha: 1, y: 0, duration: 0.9, delay, ease: 'expo.out', clearProps: 'transform' })
        gsap.to(stage, { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1.3, delay: delay + STAGE_AFTER_LABEL_S, ease: 'expo.out', clearProps: 'transform,filter' })
      })
      playCta()
    }
    ctx.add(() => {
      ScrollTrigger.create({ trigger: label, start: 'top 82%', end: 'max', once: true, onEnter: () => { labelSeen = true; playLabel() } })
      ScrollTrigger.create({ trigger: cta, start: 'top 88%', end: 'max', once: true, onEnter: () => { ctaSeen = true; playCta() } })
    })
    const cancel = onPageReveal(() => {
      readyAt = now() + COVER_SETTLE_S
      playLabel()
    })
    return () => {
      cancel()
      ctx.revert()
    }
  }, [reducedMotion])

  return (
    <section aria-label={t({ es: 'El producto', en: 'The product' })} className="relative overflow-x-clip px-[var(--gutter)] pb-[clamp(5rem,3rem+6vw,9rem)] pt-[clamp(3rem,2rem+3vw,6rem)]">
      <div className="mx-auto max-w-6xl">
        {/* El nodo al que llega la fibra de la portada */}
        <div ref={labelRef} className="mb-[clamp(1.5rem,1rem+2vw,3rem)] flex justify-center">
          <SectionLabel index="00" thread={false} fiberTo={fiberTo}>
            {t({ es: 'El producto', en: 'The product' })}
          </SectionLabel>
        </div>

        <div ref={stageRef}>
          <Stage screens={showcase.screens} narrow={narrow} reducedMotion={reducedMotion} />
        </div>

        {/* La invitación a leer cómo se hizo: solo el botón */}
        <div ref={ctaRef} className="mx-auto mt-[clamp(3rem,2rem+4vw,6rem)] flex justify-center">
          <button
            type="button"
            data-sc-reveal
            onClick={() => scrollToTarget(FIRST_CHAPTER)}
            className="group relative flex items-center gap-3 rounded-full border border-signal/50 bg-signal/10 py-2 pl-5 pr-2 text-sm text-paper transition-[background-color,border-color] duration-300 hover:border-signal hover:bg-signal/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal"
          >
            {t({ es: 'Conoce cómo se construyó', en: 'See how it was built' })}
            <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-signal text-on-signal transition-transform duration-300 group-hover:translate-y-0.5">
              ↓
            </span>
            {fiberFrom && <span data-fiber-start={fiberFrom} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[calc(100%+10px)] h-px w-px" />}
          </button>
        </div>
      </div>
    </section>
  )
}
