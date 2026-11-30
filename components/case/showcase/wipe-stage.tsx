'use client'

import { useRef } from 'react'
import { ShowcaseFrame, stageBoxHeight, StageGlow, useStageTimeline, type StageProps } from './shared'

/** Proporción de la pantalla donde se cambian los temas */
const ASPECT = '16 / 10'

/**
 * Cortina de temas (Thema): una sola pantalla en la que, con el scroll, una línea de luz barre de
 * derecha a izquierda y deja ver el tema siguiente, uno tras otro, hasta volver al principal.
 */
export function WipeStage({ screens, narrow, reducedMotion, height, lazy = false }: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  // Se empieza por las secundarias y la principal es la última en aparecer (queda a la vista).
  const [main, ...rest] = screens
  const sequence = [...rest, main]

  useStageTimeline(
    rootRef,
    (tl, q) => {
      const frame = q('[data-wipe-frame]')[0]
      if (frame) tl.fromTo(frame, { rotationX: 14, rotationY: -12, scale: 0.94 }, { rotationX: 4, rotationY: -4, scale: 1, duration: sequence.length - 1 }, 0)
      const line = q('[data-wipe-line]')[0]
      q('[data-wipe-layer]').forEach((el, i) => {
        if (i === 0) return
        const at = i - 1
        tl.fromTo(el, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 }, at)
        if (line) tl.fromTo(line, { left: '100%', autoAlpha: 1 }, { left: '0%', autoAlpha: i === sequence.length - 1 ? 0 : 1, duration: 1 }, at)
      })
    },
    [narrow],
    reducedMotion,
  )

  return (
    <div ref={rootRef} className="relative mx-auto grid place-items-center [perspective:2000px]" style={{ height: stageBoxHeight({ narrow, height }) }}>
      <StageGlow />
      <div data-wipe-frame className="relative" style={{ width: narrow ? '94%' : '76%', aspectRatio: ASPECT }}>
        {sequence.map((screen, i) => (
          <div key={screen.src} data-wipe-layer className="absolute inset-0" style={i > 0 ? { clipPath: 'inset(0% 0% 0% 0%)' } : undefined}>
            <ShowcaseFrame screen={screen} cover priority={!lazy && screen === main} sizes="(max-width: 767px) 94vw, 76vw" />
          </div>
        ))}
        {/* La línea de luz que va dejando ver el tema siguiente */}
        <span
          data-wipe-line
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -top-3 w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-white to-transparent opacity-0 shadow-[0_0_18px_4px_rgb(var(--signal)/0.85)]"
          style={{ left: '0%' }}
        />
      </div>
    </div>
  )
}
