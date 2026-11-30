'use client'

import { useEffect, useRef } from 'react'
import { ToneSection } from '@/components/ui/tone-section'
import { SectionLabel } from '@/components/ui/section-label'
import { TransitionLink } from '@/components/transition/page-transition'
import { SHOWCASE_STAGES } from '@/components/case/showcase/stages'
import { useNarrow } from '@/components/case/kit/use-narrow'
import { gsap, ScrollTrigger } from '@/lib/motion'
import { useA11y } from '@/lib/a11y'
import { useLocale } from '@/lib/i18n'
import { projectTone } from '@/lib/palettes'
import { COPY } from '@/lib/content/copy'
import { SHOWCASES, type Showcase } from '@/lib/content/showcases'
import type { Project } from '@/lib/content/projects'
import { backdropQuiet } from './backdrop-journey'
import { ProjectGlyph } from './work-orbit/orbit-node'

/**
 * El producto de cada proyecto, el mismo de «El producto» en su caso. Barberlytics muestra la
 * agenda que se arma (su calendario).
 */
const CARD_SHOWCASES: Readonly<Record<string, Showcase>> = {
  objetivos: SHOWCASES.objetivos,
  barberlytics: SHOWCASES.plataforma,
  sellup: SHOWCASES.sellup,
  encuestas: SHOWCASES.encuestas,
}
/** Alto del producto dentro de la tarjeta */
const STAGE_HEIGHT = { wide: 'clamp(280px, 28vw, 400px)', narrow: 'clamp(240px, 66vw, 330px)' }
/** Cascada: el título palabra por palabra y, cuando ya está, las tarjetas una tras otra (s) */
const WORD_STAGGER_S = 0.09
const CARDS_AFTER_TITLE_S = 0.5
const CARD_STAGGER_S = 0.15
/** Cómo llega cada tarjeta: desde abajo y desenfocada */
const CARD_FROM = { autoAlpha: 0, y: 70, filter: 'blur(10px)' }
/** Mientras se ven las tarjetas, el fondo se calma para que se lean */
const QUIET_LEVEL = 0.85

/**
 * Proyectos en tarjetas: cada una muestra su producto en uso, animado como en su caso (las
 * pantallas flotan, se abren en abanico, se separan en capas o la agenda se arma), con su nombre,
 * de qué trata y el botón para verlo. En pantallas anchas van en dos columnas desfasadas.
 */
export function WorkCards({ projects }: { projects: readonly Project[] }) {
  const { t } = useLocale()
  const { reducedMotion } = useA11y()
  const narrow = useNarrow()
  const rootRef = useRef<HTMLDivElement>(null)
  const title = t(COPY.work.title)

  // En cascada: la etiqueta (sube sola), el título palabra por palabra y luego las tarjetas.
  useEffect(() => {
    const root = rootRef.current
    if (!root || reducedMotion) return
    const now = () => performance.now() / 1000
    let titleAt = 0
    const ctx = gsap.context(() => {
      const words = root.querySelectorAll('[data-work-word]')
      gsap.set(words, { autoAlpha: 0, yPercent: 55, filter: 'blur(10px)' })
      gsap.set('[data-work-card]', CARD_FROM)
      ScrollTrigger.create({
        trigger: root,
        start: 'top 75%',
        end: 'max',
        once: true,
        onEnter: () => {
          titleAt = now()
          gsap.to(words, { autoAlpha: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.9, stagger: WORD_STAGGER_S, ease: 'expo.out', clearProps: 'filter' })
        },
      })
      ScrollTrigger.batch('[data-work-card]', {
        start: 'top 88%',
        once: true,
        onEnter: (cards) => {
          const delay = titleAt ? Math.max(0, titleAt + CARDS_AFTER_TITLE_S - now()) : CARDS_AFTER_TITLE_S
          gsap.to(cards, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: CARD_STAGGER_S, delay, ease: 'expo.out', clearProps: 'transform,filter' })
        },
      })
      // El fondo se calma mientras las tarjetas están en pantalla.
      ScrollTrigger.create({
        trigger: root,
        start: 'top 60%',
        end: 'bottom 30%',
        onToggle: (self) => backdropQuiet.set('work', self.isActive ? QUIET_LEVEL : 0),
      })
    }, root)
    return () => {
      backdropQuiet.set('work', 0)
      ctx.revert()
    }
  }, [reducedMotion])

  return (
    <ToneSection tone="dark" id="work" className="overflow-hidden px-[var(--gutter)] pb-[clamp(7rem,4rem+10vw,14rem)] pt-[clamp(5rem,3rem+8vw,10rem)]">
      <div ref={rootRef} data-fiber-around="proyectos" className="mx-auto flex max-w-6xl flex-col items-center">
        <SectionLabel index="01" thread={false} fiberTo="enfoque" fiberFrom="proyectos" className="mb-8">
          {t(COPY.work.label)}
        </SectionLabel>
        <h2 className="text-center text-[clamp(2.4rem,1rem+5vw,6rem)] font-light leading-[0.9] tracking-tight [text-shadow:0_2px_18px_rgb(var(--void)/0.85)]">
          {title.split(' ').map((word, i, all) => (
            <span key={i} data-work-word className="inline-block">
              {word}
              {i < all.length - 1 && '\u00a0'}
            </span>
          ))}
        </h2>

        <ul className="mt-[clamp(3rem,2rem+4vw,6rem)] grid w-full gap-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)] md:grid-cols-2">
          {projects.map((project, i) => (
            // La segunda columna baja un poco: las tarjetas se leen como un recorrido, no como una tabla
            <li key={project.slug} className={i % 2 === 1 ? 'md:translate-y-[clamp(3rem,1rem+5vw,7rem)]' : ''}>
              <WorkCard project={project} narrow={narrow} reducedMotion={reducedMotion} />
            </li>
          ))}
        </ul>
      </div>
    </ToneSection>
  )
}

interface WorkCardProps {
  project: Project
  narrow: boolean
  reducedMotion: boolean
}

/** Una tarjeta: el producto animado arriba y, debajo, la marca, el nombre, de qué trata y «Ver caso» */
function WorkCard({ project, narrow, reducedMotion }: WorkCardProps) {
  const { t } = useLocale()
  const showcase = CARD_SHOWCASES[project.slug]
  const Stage = showcase ? SHOWCASE_STAGES[showcase.variant] : null
  const tone = projectTone(project.slug)
  const projectTitle = t(project.title)
  const open = t(COPY.work.open)

  return (
    <TransitionLink
      href={`/proyectos/${project.slug}`}
      transitionLabel={`N° ${project.frequency} · ${projectTitle}`}
      data-work-card
      data-cursor={open}
      className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[rgb(var(--void)/0.6)] outline-none backdrop-blur-sm transition-[border-color,box-shadow,transform] duration-700 ease-expo hover:-translate-y-1.5 hover:border-[rgb(var(--tone)/0.55)] hover:shadow-[0_40px_100px_-40px_rgb(var(--tone)/0.75)] focus-visible:border-[rgb(var(--tone)/0.7)] focus-visible:ring-2 focus-visible:ring-[rgb(var(--tone))]"
      style={{ '--tone': tone } as React.CSSProperties}
    >
      {/* El halo del color del proyecto, que se enciende al pasar el cursor */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-50 transition-opacity duration-700 group-hover:opacity-100" style={{ background: `radial-gradient(120% 75% at 50% 0%, rgb(${tone} / 0.24), transparent 62%)` }} />

      {/* El producto en uso (no recibe clics: toda la tarjeta lleva al caso) */}
      <div className="pointer-events-none relative px-[7%] pt-[6%] transition-transform duration-[900ms] ease-expo group-hover:scale-[1.04]">
        {Stage && showcase && <Stage screens={showcase.screens} narrow height={narrow ? STAGE_HEIGHT.narrow : STAGE_HEIGHT.wide} reducedMotion={reducedMotion} lazy />}
      </div>

      <div className="relative flex flex-1 flex-col items-start gap-3 border-t border-white/10 px-6 pb-6 pt-5 text-left md:px-8 md:pb-8">
        <div className="flex w-full items-center gap-3">
          {/* De aquí sale la transición al caso */}
          <span data-transition-source className="relative">
            <ProjectGlyph project={project} className="h-9 w-9 transition-transform duration-500 ease-expo group-hover:scale-110" />
          </span>
          <span className="brand-title text-[0.68rem] opacity-70">{project.client}</span>
          <span className="mono-label ml-auto tabular-nums opacity-50">N° {project.frequency}</span>
        </div>
        <h3 className="text-[clamp(1.6rem,1rem+1.6vw,2.4rem)] font-light leading-[1.05] tracking-tight">{projectTitle}</h3>
        <p className="line-clamp-2 max-w-[52ch] text-sm leading-relaxed text-paper/65">{t(project.tagline)}</p>
        <span className="btn-ghost-dot mt-auto inline-flex items-center gap-3 rounded-full border border-white/20 px-5 py-2.5 transition-[border-color,background-color,color,box-shadow] duration-500 ease-expo">
          <span className="mono-label">{open}</span>
          <span aria-hidden="true" className="transition-transform duration-500 ease-expo group-hover:rotate-45">
            ↗
          </span>
        </span>
      </div>
    </TransitionLink>
  )
}
