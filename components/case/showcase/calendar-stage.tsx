'use client'

import { useRef } from 'react'
import { gsap } from '@/lib/motion'
import { useLocale } from '@/lib/i18n'
import { stageBoxHeight, StageGlow, useStageTimeline, type StageProps } from './shared'

/**
 * Dónde está cada cita en la captura de la agenda (cal-color-service.webp, 2000×1250): columna del
 * barbero y franja vertical, medidas sobre la imagen a 1000×625 px.
 */
const COLUMN_LEFT = [107, 217, 327, 437, 547, 657, 767, 877]
const COLUMN_WIDTH = 104
const IMAGE = { w: 1000, h: 625 }
const APPOINTMENTS: readonly (readonly [column: number, top: number, bottom: number])[] = [
  [0, 177, 209], [0, 300, 332], [0, 370, 436], [0, 440, 540],
  [1, 141, 209], [1, 211, 280], [1, 282, 314], [1, 352, 400], [1, 440, 472], [1, 475, 507], [1, 545, 577],
  [2, 177, 209], [2, 282, 350], [2, 422, 442], [2, 475, 507],
  [3, 160, 191], [3, 195, 227], [3, 265, 284], [3, 404, 470], [3, 475, 507], [3, 545, 600],
  [4, 121, 175], [4, 211, 262],
  [5, 195, 227], [5, 264, 298], [5, 440, 488], [5, 527, 600],
  [6, 160, 191],
  [7, 160, 180], [7, 212, 261], [7, 298, 332], [7, 404, 436], [7, 475, 523],
]

/** Cada cita como un recorte de la misma captura, en % de la imagen, en el orden en que llegan (de arriba abajo) */
const PIECES = APPOINTMENTS.map(([column, top, bottom]) => ({
  x: (COLUMN_LEFT[column] / IMAGE.w) * 100,
  y: (top / IMAGE.h) * 100,
  w: (COLUMN_WIDTH / IMAGE.w) * 100,
  h: ((bottom - top) / IMAGE.h) * 100,
})).sort((a, b) => a.y - b.y || a.x - b.x)

/** De dónde llega cada cita: profundidad, altura y giro (variados pero siempre iguales) */
const flight = (i: number) => {
  const r = (k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5
  return { z: 260 + r(1) * 340, y: -60 - r(2) * 90, rotationX: (r(3) - 0.5) * 60, rotationY: (r(4) - 0.5) * 44 }
}

/** Inclinación de la agenda: al llegar (como sobre una mesa) y ya armada */
const BOARD = { from: { x: 42, z: -10, scale: 0.9 }, to: { x: 12, z: -3, scale: 1 } }

/**
 * La agenda que se arma (Plataforma): la captura real del día, apagada y en perspectiva; con el
 * scroll cada cita llega desde el espacio, girando, y cae justo en su horario. Al terminar la
 * agenda se enciende entera. Cada cita es un recorte de la misma captura: encaja exacta.
 */
export function CalendarStage({ screens, narrow, reducedMotion, height }: StageProps) {
  const { t } = useLocale()
  const rootRef = useRef<HTMLDivElement>(null)
  const screen = screens[0]

  useStageTimeline(
    rootRef,
    (tl, q) => {
      const board = q('[data-cal-board]')[0]
      if (board) {
        gsap.set(board, { xPercent: -50, yPercent: -50 })
        tl.fromTo(board, { rotationX: BOARD.from.x, rotationZ: BOARD.from.z, scale: BOARD.from.scale }, { rotationX: BOARD.to.x, rotationZ: BOARD.to.z, scale: BOARD.to.scale, duration: 1 }, 0)
      }
      const base = q('[data-cal-base]')[0]
      if (base) tl.fromTo(base, { filter: 'brightness(0.28) saturate(0.3)' }, { filter: 'brightness(1) saturate(1)', duration: 0.35 }, 0.65)
      const pieces = q('[data-cal-piece]')
      pieces.forEach((el, i) => {
        tl.fromTo(el, { autoAlpha: 0, ...flight(i) }, { autoAlpha: 1, z: 0, y: 0, rotationX: 0, rotationY: 0, duration: 0.3, ease: 'power2.out' }, (i / pieces.length) * 0.6)
      })
    },
    [narrow],
    reducedMotion,
  )

  return (
    <div ref={rootRef} className="relative mx-auto [perspective:2200px]" style={{ height: stageBoxHeight({ narrow, height }) }}>
      <StageGlow />
      <div data-cal-board className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]" style={{ width: narrow ? '100%' : '90%', aspectRatio: `${screen.w} / ${screen.h}` }}>
        {/* La agenda del día, apagada hasta que llegan sus citas */}
        {/* eslint-disable-next-line @next/next/no-img-element -- la misma imagen original que usan los recortes de las citas (una sola descarga) */}
        <img
          data-cal-base
          src={screen.src}
          alt={t(screen.alt)}
          width={screen.w}
          height={screen.h}
          draggable={false}
          className="absolute inset-0 h-full w-full rounded-xl border border-white/12 shadow-[0_50px_120px_-30px_rgba(0,0,0,0.95),0_0_60px_-20px_rgb(var(--signal)/0.45)]"
        />
        {/* Las citas: recortes de la misma captura que llegan girando y caen en su lugar */}
        {PIECES.map((p, i) => (
          <span
            key={i}
            data-cal-piece
            aria-hidden="true"
            className="pointer-events-none absolute rounded-[3px] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.85),0_0_22px_-8px_rgb(var(--signal)/0.7)]"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.w}%`,
              height: `${p.h}%`,
              backgroundImage: `url(${screen.src})`,
              backgroundSize: `${10000 / p.w}% ${10000 / p.h}%`,
              backgroundPosition: `${(p.x / (100 - p.w)) * 100}% ${(p.y / (100 - p.h)) * 100}%`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
