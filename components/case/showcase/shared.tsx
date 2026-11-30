'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import { gsap } from '@/lib/motion'
import { useLocale } from '@/lib/i18n'
import type { ShowcaseScreen } from '@/lib/content/showcases'

/** Una pantalla es de teléfono si es bastante más alta que ancha */
export const isPortrait = (s: ShowcaseScreen): boolean => s.h > s.w * 1.3

/** Alto del escenario: igual para todos los diseños, para que la vitrina ocupe lo mismo en cada caso */
export const stageHeight = (narrow: boolean): string => (narrow ? 'clamp(320px, 96vw, 540px)' : 'clamp(440px, 52vw, 760px)')

/** Lo que recibe cada diseño de vitrina */
export interface StageProps {
  screens: readonly ShowcaseScreen[]
  narrow: boolean
  reducedMotion: boolean
  /** Alto propio (p. ej. dentro de una tarjeta del inicio); por defecto el de la vitrina del caso */
  height?: string
  /** Sin prioridad de carga: las pantallas bajan cuando se acercan (p. ej. en el inicio) */
  lazy?: boolean
}

/** El alto del escenario de un diseño: el propio si lo trae, o el de la vitrina */
export const stageBoxHeight = ({ narrow, height }: Pick<StageProps, 'narrow' | 'height'>): string => height ?? stageHeight(narrow)

interface FrameProps {
  screen: ShowcaseScreen
  /** De teléfono (bisel redondeado) o de escritorio (bordes finos); por defecto según sus medidas */
  portrait?: boolean
  priority?: boolean
  /** Recorta la imagen a la caja que le den (en vez de seguir su propia proporción) */
  cover?: boolean
  className?: string
  sizes?: string
}

/** Una pantalla del producto en su marco, con el brillo del color del proyecto. Se amplía al tocarla. */
export function ShowcaseFrame({ screen, portrait = isPortrait(screen), priority = false, cover = false, className = '', sizes }: FrameProps) {
  const { t } = useLocale()
  return (
    <div
      data-sc-screen
      className={`overflow-hidden border border-white/12 bg-[#0c0d10] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgb(var(--signal)/0.08),0_0_60px_-20px_rgb(var(--signal)/0.45)] ${
        portrait ? 'rounded-[26px] p-[5px]' : 'rounded-xl'
      } ${cover ? 'h-full w-full' : ''} ${className}`}
    >
      <Image
        src={screen.src}
        alt={t(screen.alt)}
        width={screen.w}
        height={screen.h}
        priority={priority}
        draggable={false}
        sizes={sizes ?? (portrait ? '(max-width: 767px) 30vw, 16vw' : '(max-width: 767px) 90vw, 66vw')}
        className={`block w-full ${cover ? 'h-full object-cover object-top' : 'h-auto'} ${portrait ? 'rounded-[21px]' : ''}`}
      />
    </div>
  )
}

/** Halo del color del proyecto detrás de la escena, y un reflejo como piso */
export function StageGlow() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(var(--signal)/0.28),transparent)] blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[-6%] left-1/2 h-[18%] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(var(--signal)/0.18),transparent)] blur-xl" />
    </>
  )
}

/**
 * La animación de un diseño, atada al scroll: `build` arma una línea de tiempo que va del estado de
 * llegada al final; corre mientras el escenario entra y se centra en pantalla. Sin movimiento, se
 * muestra directamente el estado final.
 */
export function useStageTimeline(
  rootRef: React.RefObject<HTMLElement | null>,
  build: (tl: gsap.core.Timeline, q: (selector: string) => Element[]) => void,
  deps: readonly unknown[],
  reducedMotion: boolean,
) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const tl = gsap.timeline(
        reducedMotion ? { paused: true } : { defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top 90%', end: 'center 45%', scrub: 0.8 } },
      )
      build(tl, q)
      if (reducedMotion) tl.progress(1)
    }, root)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `build` se rearma con `deps`
  }, [rootRef, reducedMotion, ...deps])
}
