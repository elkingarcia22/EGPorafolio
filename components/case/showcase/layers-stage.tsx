'use client'

import { useRef } from 'react'
import { ShowcaseFrame, stageBoxHeight, StageGlow, useStageTimeline, type StageProps } from './shared'

/** Separación entre capas al llegar y ya abiertas (px) */
const GAP = { wide: { from: 10, to: 120 }, narrow: { from: 6, to: 64 } }
/** Cuánto sube en pantalla cada px de separación entre capas (por la inclinación): se compensa bajando el conjunto */
const LIFT = 0.42
/** Vista isométrica del conjunto: inclinación y giro (grados) */
const ISO = { tilt: 56, turn: { from: -42, to: -32 } }

/**
 * Capas que se separan (SellUp): las pantallas apiladas en vista isométrica, como un plano por
 * pisos; con el scroll se abren hacia arriba, la principal en lo más alto.
 */
export function LayersStage({ screens, narrow, reducedMotion, height, lazy = false }: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  // De abajo hacia arriba: la principal queda arriba del todo.
  const layers = [...screens].reverse()
  const gap = narrow ? GAP.narrow : GAP.wide

  useStageTimeline(
    rootRef,
    (tl, q) => {
      const iso = q('[data-iso]')[0]
      if (iso) tl.fromTo(iso, { rotationZ: ISO.turn.from }, { rotationZ: ISO.turn.to }, 0)
      q('[data-layer]').forEach((el, i) => {
        tl.fromTo(el, { z: i * gap.from }, { z: i * gap.to }, 0)
      })
    },
    [narrow],
    reducedMotion,
  )

  return (
    <div ref={rootRef} className="relative mx-auto [perspective:2400px]" style={{ height: stageBoxHeight({ narrow, height }) }}>
      <StageGlow />
      {/* Al abrirse, las capas crecen hacia arriba: el conjunto baja lo mismo para quedar centrado
          y no tapar la etiqueta de arriba */}
      <div className="absolute inset-0 grid place-items-center [transform-style:preserve-3d]" style={{ transform: `translateY(${(layers.length - 1) * gap.to * LIFT}px)` }}>
        <div
          data-iso
          className="relative [transform-style:preserve-3d]"
          style={{ width: narrow ? '72%' : '50%', aspectRatio: `${screens[0].w} / ${screens[0].h}`, transform: `rotateX(${ISO.tilt}deg) rotateZ(${ISO.turn.to}deg)` }}
        >
          {layers.map((screen, i) => (
            <div key={screen.src} data-layer className="absolute inset-0" style={{ transform: `translateZ(${i * gap.to}px)` }}>
              <ShowcaseFrame screen={screen} cover priority={!lazy && i === layers.length - 1} className={i < layers.length - 1 ? 'opacity-90' : ''} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
