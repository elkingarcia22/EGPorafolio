'use client'

import { useEffect, useRef } from 'react'
import { gsap, scrollToTarget } from '@/lib/motion'
import { useA11y } from '@/lib/a11y'
import { useLocale } from '@/lib/i18n'
import { SectionLabel } from '@/components/ui/section-label'
import type { Showcase, ShowcaseVariant } from '@/lib/content/showcases'
import { useNarrow } from './kit/use-narrow'
import type { StageProps } from './showcase/shared'
import { FloatStage } from './showcase/float-stage'
import { FanStage } from './showcase/fan-stage'
import { LayersStage } from './showcase/layers-stage'
import { WipeStage } from './showcase/wipe-stage'
import { CalendarStage } from './showcase/calendar-stage'
import { LineupStage } from './showcase/lineup-stage'
import { VoiceStage } from './showcase/voice-stage'

/** El primer capítulo de cada caso */
const FIRST_CHAPTER = '#puntos'

/** Cada producto se muestra con su propio diseño (ver lib/content/showcases.ts) */
const STAGES: Record<ShowcaseVariant, (props: StageProps) => React.JSX.Element> = {
  float: FloatStage,
  fan: FanStage,
  layers: LayersStage,
  wipe: WipeStage,
  calendar: CalendarStage,
  lineup: LineupStage,
  voice: VoiceStage,
}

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
  const ctaRef = useRef<HTMLDivElement>(null)
  const Stage = STAGES[showcase.variant]

  // La invitación entra al llegar a ella.
  useEffect(() => {
    const cta = ctaRef.current
    if (!cta || reducedMotion) return
    const ctx = gsap.context(() => {
      gsap.from(cta.querySelectorAll('[data-sc-reveal]'), {
        autoAlpha: 0,
        y: 24,
        duration: 1,
        stagger: 0.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: cta, start: 'top 88%', once: true },
      })
    }, cta)
    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section aria-label={t({ es: 'El producto', en: 'The product' })} className="relative overflow-x-clip px-[var(--gutter)] pb-[clamp(5rem,3rem+6vw,9rem)] pt-[clamp(3rem,2rem+3vw,6rem)]">
      <div className="mx-auto max-w-6xl">
        {/* El nodo al que llega la fibra de la portada */}
        <div className="mb-[clamp(1.5rem,1rem+2vw,3rem)] flex justify-center">
          <SectionLabel index="00" thread={false} fiberTo={fiberTo}>
            {t({ es: 'El producto', en: 'The product' })}
          </SectionLabel>
        </div>

        <Stage screens={showcase.screens} narrow={narrow} reducedMotion={reducedMotion} />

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
