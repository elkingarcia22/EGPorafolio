'use client'

import { useRef } from 'react'
import { gsap } from '@/lib/motion'
import { ShowcaseFrame, stageBoxHeight, StageGlow, useStageTimeline, type StageProps } from './shared'

/** Cuánto se abre el abanico: giro de las de los lados (grados), cuánto se apartan y cuánto sube la de atrás (% de su ancho/alto) */
const SPREAD = { wide: { rot: 15, x: 36, back: -18 }, narrow: { rot: 9, x: 22, back: -12 } }

/**
 * Abanico (Encuestas): las pantallas llegan apiladas como un mazo y, con el scroll, se abren en
 * abanico desde abajo; la principal queda al frente, al centro.
 */
export function FanStage({ screens, narrow, reducedMotion, height, lazy = false }: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [main, ...rest] = screens
  // De atrás hacia adelante: la de atrás, la de la izquierda, la de la derecha y, al frente, la principal.
  const [left, right, back] = rest
  const cards = [back, left, right, main].filter(Boolean)
  const spread = narrow ? SPREAD.narrow : SPREAD.wide

  useStageTimeline(
    rootRef,
    (tl, q) => {
      const els = q('[data-fan-card]')
      gsap.set(els, { xPercent: -50, yPercent: -50, transformOrigin: '50% 150%' })
      const [b, l, r, m] = els
      if (b) tl.fromTo(b, { yPercent: -50, scale: 0.96 }, { yPercent: -50 + spread.back, scale: 0.86 }, 0)
      if (l) tl.fromTo(l, { rotation: 0, xPercent: -50 }, { rotation: -spread.rot, xPercent: -50 - spread.x }, 0)
      if (r) tl.fromTo(r, { rotation: 0, xPercent: -50 }, { rotation: spread.rot, xPercent: -50 + spread.x }, 0)
      if (m) tl.fromTo(m, { yPercent: -38, scale: 0.94 }, { yPercent: -50, scale: 1 }, 0)
    },
    [narrow],
    reducedMotion,
  )

  return (
    <div ref={rootRef} className="relative mx-auto" style={{ height: stageBoxHeight({ narrow, height }) }}>
      <StageGlow />
      {cards.map((screen, i) => (
        <div key={screen.src} data-fan-card className="absolute left-1/2 top-1/2" style={{ width: narrow ? '74%' : '50%', zIndex: i + 1 }}>
          <ShowcaseFrame screen={screen} priority={!lazy && screen === main} />
        </div>
      ))}
    </div>
  )
}
