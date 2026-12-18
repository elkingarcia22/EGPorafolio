'use client'

import { useId } from 'react'

/**
 * El isotipo de Vaho, copiado de su sistema (src/docs/components/vahoLogoSvg.ts): una V
 * monolínea cuyos brazos acaban en voluta y que se apaga hacia arriba. Lienzo de 64 × 64.
 */
export const VAHO_VIEWBOX = '0 0 64 64'
export const VAHO_PATH = 'M15 6 C18 11, 12 14, 15 20 L32 53 L49 20 C52 14, 46 11, 49 6'
export const VAHO_STROKE = 6.5

/** El degradado del tema Premium en oscuro, el mismo dorado que usa este portafolio. */
export const VAHO_GOLD = { from: '#F3E1AE', via: '#D9B36A', to: '#A8823A' } as const

interface VahoMarkProps {
  className?: string
}

/** La V con el degradado dorado: honda en el vértice, se evapora en las volutas. */
export function VahoMark({ className }: VahoMarkProps) {
  const id = `vaho${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg viewBox={VAHO_VIEWBOX} className={className} aria-hidden="true" overflow="visible">
      <defs>
        <linearGradient id={id} x1="0" y1="54" x2="0" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={VAHO_GOLD.to} />
          <stop offset="0.45" stopColor={VAHO_GOLD.via} />
          <stop offset="1" stopColor={VAHO_GOLD.from} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={VAHO_PATH} fill="none" stroke={`url(#${id})`} strokeWidth={VAHO_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
