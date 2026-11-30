'use client'

import { useRef } from 'react'
import { isPortrait, ShowcaseFrame, stageBoxHeight, StageGlow, useStageTimeline, type StageProps } from './shared'

/**
 * Dónde se para cada dispositivo sobre el piso: la web al centro, la tableta detrás a un lado y
 * los teléfonos adelante (escritorio / teléfono). Los teléfonos se reconocen por sus medidas.
 */
const SPOTS = {
  wide: { main: { width: '56%', left: '22%', bottom: '14%', z: 2 }, phones: [{ width: '13%', left: '9%', bottom: '4%', z: 4 }, { width: '14%', right: '8%', bottom: '2%', z: 5 }], other: { width: '30%', left: '1%', bottom: '30%', z: 1 } },
  narrow: { main: { width: '82%', left: '9%', bottom: '24%', z: 2 }, phones: [{ width: '27%', left: '2%', bottom: '2%', z: 4 }, { width: '28%', right: '2%', bottom: '0%', z: 5 }], other: null },
} as const

/**
 * Los dispositivos en fila (Reserva): la reserva en la web, la tableta del local y los teléfonos,
 * que suben uno tras otro con el scroll y se paran juntos sobre el mismo piso.
 */
export function LineupStage({ screens, narrow, reducedMotion, height, lazy = false }: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const spots = narrow ? SPOTS.narrow : SPOTS.wide
  const [main, ...rest] = screens
  const phones = rest.filter(isPortrait).slice(0, spots.phones.length)
  const other = spots.other ? rest.find((s) => !isPortrait(s)) : undefined
  // Orden de subida: lo de atrás primero, la web, y los teléfonos al final (los de adelante).
  const items = [
    ...(other && spots.other ? [{ screen: other, spot: spots.other }] : []),
    { screen: main, spot: spots.main },
    ...phones.map((screen, i) => ({ screen, spot: spots.phones[i] })),
  ]

  useStageTimeline(
    rootRef,
    (tl, q) => {
      q('[data-lineup-item]').forEach((el, i) => {
        tl.fromTo(el, { autoAlpha: 0, y: 160, rotationX: 18 }, { autoAlpha: 1, y: 0, rotationX: 0, duration: 0.5 }, i * 0.16)
      })
    },
    [narrow],
    reducedMotion,
  )

  return (
    <div ref={rootRef} className="relative mx-auto [perspective:1800px]" style={{ height: stageBoxHeight({ narrow, height }) }}>
      <StageGlow />
      {items.map(({ screen, spot }) => {
        const { z, ...pos } = spot
        return (
          <div key={screen.src} data-lineup-item className="absolute" style={{ ...pos, zIndex: z }}>
            <ShowcaseFrame screen={screen} priority={!lazy && screen === main} />
          </div>
        )
      })}
    </div>
  )
}
