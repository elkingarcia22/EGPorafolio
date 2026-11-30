'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Chapter, type ChapterEntry, type ChapterMeta } from '@/components/case/chapter'
import { ChapterRail } from '@/components/case/chapter-rail'
import { BARBERLYTICS_BACK } from '../shared/back-link'
import { BackToBarberlytics } from '../shared/back-to-barberlytics'
import { ProductShowcase } from '@/components/case/product-showcase'
import { SHOWCASES } from '@/lib/content/showcases'
import { NeuralBackdrop } from '@/components/home/neural-backdrop'
import { backdropQuiet } from '@/components/home/backdrop-journey'
import { SectionFiber } from '@/components/home/section-fiber'
import { ScrollTrigger } from '@/lib/motion'
import { useA11y } from '@/lib/a11y'
import { useLocale } from '@/lib/i18n'
import { COPY } from '@/lib/content/copy'
import { THEMA_CASE } from '@/lib/content/cases/barberlytics/thema-case'
import { useReveal } from '../use-reveal'
import { ThemaHero } from './thema-hero'
import { ThemaDots } from './thema-dots'
import { TokenAgreement } from './token-agreement'
import { ThemaIdea } from './thema-idea'
import { LogoSketches } from './logo-sketches'
import { ThemaForm } from './thema-form'
import { AiGate } from './ai-gate'
import { ThemaImpact } from './thema-impact'
import { ThemaDemo } from './thema-demo'
import './thema.css'

type ChapterKey = 'puntos' | 'patrones' | 'idea' | 'bocetos' | 'ia' | 'impacto' | 'demo'

/** La red de fondo, calmada al máximo: en la portada y en los capítulos */
const QUIET = 1

/** Cada capítulo llega de una manera distinta; a todos llega una fibra desde el anterior */
const CHAPTERS: readonly { id: ChapterKey; entry: ChapterEntry }[] = [
  { id: 'puntos', entry: 'bloom' },
  { id: 'patrones', entry: 'thread' },
  { id: 'idea', entry: 'warp' },
  { id: 'bocetos', entry: 'thread' },
  { id: 'ia', entry: 'warp' },
  { id: 'impacto', entry: 'thread' },
  { id: 'demo', entry: 'bloom' },
]

/** 04 · Bocetos y forma: del boceto al logo oficial y, debajo, el sistema construido (un solo capítulo, como en Objetivos) */
function ThemaSketchesAndForm() {
  return (
    <div>
      <LogoSketches />
      <div className="mt-[clamp(4rem,3rem+4vw,7rem)]">
        <ThemaForm />
      </div>
    </div>
  )
}

const CONTENT: Record<ChapterKey, React.ComponentType> = {
  puntos: ThemaDots,
  patrones: TokenAgreement,
  idea: ThemaIdea,
  bocetos: ThemaSketchesAndForm,
  ia: AiGate,
  impacto: ThemaImpact,
  demo: ThemaDemo,
}

/**
 * Caso Thema: portada con la cinta «un color → un tema», índice fijo y siete
 * capítulos sobre la misma red de fondo, unidos por fibras que se tienden con
 * el scroll; al final, de vuelta a Barberlytics.
 */
export function ThemaCase() {
  const { t } = useLocale()
  const { reducedMotion } = useA11y()
  const ref = useRef<HTMLDivElement>(null)
  useReveal(ref, reducedMotion)

  useEffect(() => {
    backdropQuiet.set('case', QUIET)
    // Se vuelve a medir cuando el contenido de los capítulos ya está montado.
    ScrollTrigger.refresh()
    return () => backdropQuiet.set('case', 0)
  }, [])

  const c = COPY.case.chapters
  const chapters: readonly ChapterMeta[] = useMemo(() => {
    const titles: Record<ChapterKey, string> = {
      puntos: t(c.problem),
      patrones: t(c.research),
      idea: t(c.idea),
      bocetos: t({ es: 'Bocetos y forma', en: 'Sketches and form' }),
      ia: t(c.ai),
      impacto: t(c.results),
      demo: t({ es: 'Demo', en: 'Demo' }),
    }
    return CHAPTERS.map((ch, i) => ({ id: ch.id, index: String(i + 1).padStart(2, '0'), title: titles[ch.id], tone: 'dark' as const, entry: ch.entry, fiberTo: `th-${ch.id}` }))
  }, [t, c])

  return (
    <article ref={ref} className="overflow-x-clip">
      <NeuralBackdrop />
      {/* Del pie de la portada (al centro, sin cruzar sus textos) baja una fibra hasta el nodo de la vitrina («00 · El producto») */}
      <SectionFiber id="th-producto" from="th-puntos" side="down" startBelow>
      {/* Bajo la vitrina del producto, del botón «Conoce cómo se construyó» baja la fibra en curva hasta «Los puntos» */}
      <SectionFiber id="th-puntos" side="down">
      <ThemaHero />
      {/* El producto terminado, antes de contar cómo se hizo */}
      <ProductShowcase showcase={SHOWCASES.thema} fiberTo="th-producto" fiberFrom="th-puntos" />
      <div className="px-[var(--gutter)] lg:pl-[calc(var(--gutter)+88px)]">
        <ChapterRail chapters={chapters} label={t(THEMA_CASE.title)} back={BARBERLYTICS_BACK} />
        {/* De la última cifra de «Los puntos» a «Patrones» */}
        <SectionFiber id="th-patrones" side="right">
        {/* De lo prohibido a «La idea» */}
        <SectionFiber id="th-idea" side="left">
        {/* Del último principio a «Bocetos» */}
        <SectionFiber id="th-bocetos" side="right">
        {/* Del carrete de componentes a «IA en el proceso» */}
        <SectionFiber id="th-ia" side="down">
        {/* Del pie de «IA en el proceso» baja a «Impacto» */}
        <SectionFiber id="th-impacto" side="down">
        {/* De la calidad a «Demo» */}
        <SectionFiber id="th-demo" side="down">
        <div className="mx-auto min-w-0 max-w-6xl">
          {chapters.map((meta) => {
            const Content = CONTENT[meta.id as ChapterKey]
            return (
              <Chapter key={meta.id} meta={meta}>
                <Content />
              </Chapter>
            )
          })}
        </div>
        </SectionFiber>
        </SectionFiber>
        </SectionFiber>
        </SectionFiber>
        </SectionFiber>
        </SectionFiber>
      </div>
      </SectionFiber>
      </SectionFiber>
      <BackToBarberlytics />
    </article>
  )
}
