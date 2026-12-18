'use client'

import { useEffect, useRef, useState } from 'react'
import { useA11y } from '@/lib/a11y'
import { useLocale, type L } from '@/lib/i18n'
import { THEMA_CASE } from '@/lib/content/cases/barberlytics/thema-case'
import { useInView } from './use-in-view'
import { ChapterHead } from './chapter-head'
import { VAHO_GOLD, VAHO_PATH, VahoMark } from './vaho/vaho-logo'

const INK = 'rgba(239,233,221,0.8)'
const GOLD = VAHO_GOLD.via

/** Un trazo de vapor que sube: una S suave desde `bottom` hasta `top` (lienzo de 64, como el logo). */
function curl(x: number, bottom: number, top: number, sway: number): string {
  const third = (bottom - top) / 3
  return `M${x} ${bottom} C${x - sway} ${bottom - third}, ${x + sway} ${bottom - third * 1.4}, ${x} ${bottom - third * 2} S${x - sway * 0.6} ${top + third * 0.4}, ${x} ${top}`
}
const square = (x: number, y: number, s: number) => `M${x + 5} ${y} H${x + s - 5} Q${x + s} ${y} ${x + s} ${y + 5} V${y + s - 5} Q${x + s} ${y + s} ${x + s - 5} ${y + s} H${x + 5} Q${x} ${y + s} ${x} ${y + s - 5} V${y + 5} Q${x} ${y} ${x + 5} ${y} Z`
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`
const rhombus = (y: number) => `M8 ${y} L32 ${y - 10} L56 ${y} L32 ${y + 10} Z`

interface Direction {
  name: L
  note: L
  paths: readonly string[]
  accent?: readonly string[]
}

/** Seis de las propuestas de Vaho (las siete rondas de su página de marca), en un lienzo de 64 × 64. */
const DIRECTIONS: readonly Direction[] = [
  {
    name: { es: 'Espejo', en: 'Mirror' },
    note: { es: 'El espejo de la barbería con el vaho que sube. Lo más literal.', en: 'The barbershop mirror with rising steam. The most literal.' },
    paths: ['M24 7 H40 Q57 7 57 24 V40 Q57 57 40 57 H24 Q7 57 7 40 V24 Q7 7 24 7 Z'],
    accent: [curl(23, 46, 22, 4), curl(32, 48, 17, 4.5), curl(41, 46, 24, 4)],
  },
  {
    name: { es: 'Retícula', en: 'Grid' },
    note: { es: 'Cuatro piezas, y la cuarta ya es vapor: lo que construyes con el sistema sube.', en: 'Four pieces, and the fourth is already steam: what you build with the system rises.' },
    paths: [square(8, 8, 22), square(8, 34, 22), square(34, 34, 22)],
    accent: [curl(39.5, 29, 8, 3.2), curl(50, 29, 11, 3.2)],
  },
  {
    name: { es: 'Llaves', en: 'Braces' },
    note: { es: 'El vapor entre las llaves del código: el sistema es código.', en: 'Steam between code braces: the system is code.' },
    paths: ['M21 9 C15 9, 15 13, 15 19 L15 25 C15 29, 12 32, 8 32 C12 32, 15 35, 15 39 L15 45 C15 51, 15 55, 21 55', 'M43 9 C49 9, 49 13, 49 19 L49 25 C49 29, 52 32, 56 32 C52 32, 49 35, 49 39 L49 45 C49 51, 49 55, 43 55'],
    accent: [curl(27, 46, 20, 3.5), curl(37, 48, 14, 3.5)],
  },
  {
    name: { es: 'Nodos', en: 'Nodes' },
    note: { es: 'Un árbol de componentes: todo nace de la misma base. Fue finalista.', en: 'A component tree: everything grows from one base. A finalist.' },
    paths: ['M32 46 L19 35', 'M32 46 L45 35', circle(32, 52, 6), circle(16, 32, 4.5), circle(48, 32, 4.5)],
    accent: [curl(16, 25, 6, 3.2), curl(48, 25, 8, 3.2)],
  },
  {
    name: { es: 'Capas', en: 'Layers' },
    note: { es: 'Tokens, componentes y, arriba, la capa que ya se fue.', en: 'Tokens, components and, on top, the layer already gone.' },
    paths: [rhombus(46), rhombus(34)],
    accent: [rhombus(22)],
  },
  {
    name: { es: 'La V', en: 'The V' },
    note: { es: 'La inicial del nombre, con los brazos que se deshacen en vapor.', en: 'The name’s initial, its arms dissolving into steam.' },
    paths: ['M15 28 L32 55 L49 28'],
    accent: ['M15 28 C10 22, 19 18, 14 12 C11 8, 15 5, 18 4', 'M49 28 C54 22, 45 18, 50 12 C53 8, 49 5, 46 4'],
  },
]

/** Lo que se queda, en orden: el vapor, la V que se evapora y el isotipo (lienzo de 64 × 64) */
const KEEPS: readonly { label: L; paths: readonly string[]; accent: readonly string[] }[] = [
  { label: { es: 'Solo vapor', en: 'Just steam' }, paths: [], accent: [curl(17, 56, 20, 6), curl(32, 58, 6, 7), curl(47, 56, 16, 6)] },
  { label: { es: 'La V que se evapora', en: 'The V that evaporates' }, paths: ['M15 28 L32 55 L49 28'], accent: ['M15 28 C10 22, 19 18, 14 12', 'M49 28 C54 22, 45 18, 50 12'] },
  { label: { es: 'La V con voluta', en: 'The V with a curl' }, paths: [], accent: [VAHO_PATH] },
]

/** Ritmo de la secuencia al entrar (ms): cada dirección, cada paso de lo que se queda y el logo */
const PACE = { first: 300, sketch: 200, keep: 420 } as const
/** Pasos: 1–6 las direcciones; 7–9 lo que se queda; 10 el logo oficial */
const LAST = DIRECTIONS.length + KEEPS.length + 1

function Strokes({ paths, accent, on, width = 2.4 }: { paths: readonly string[]; accent?: readonly string[]; on: boolean; width?: number }) {
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible" aria-hidden="true">
      {paths.map((d, i) => (
        <path key={d} d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" className={on ? 'th-draw' : ''} style={{ strokeDasharray: 1, strokeDashoffset: on ? undefined : 1, animationDelay: `${i * 70}ms` }} />
      ))}
      {accent?.map((d, i) => (
        <path key={d} d={d} pathLength={1} fill="none" stroke={GOLD} strokeWidth={width + 0.4} strokeLinecap="round" strokeLinejoin="round" className={on ? 'th-draw' : ''} style={{ strokeDasharray: 1, strokeDashoffset: on ? undefined : 1, animationDelay: `${(paths.length + i) * 70}ms` }} />
      ))}
    </svg>
  )
}

/**
 * 04 · Bocetos de Vaho: la marca primero. Seis de las propuestas del logo se
 * dibujan solas, una tras otra; después, lo que se queda —el vapor, la V que se
 * evapora, la V con voluta— y al final el logo oficial. Tocar una muestra su idea.
 */
export function LogoSketches() {
  const { t } = useLocale()
  const { reducedMotion } = useA11y()
  const { chapters } = THEMA_CASE
  const rootRef = useRef<HTMLDivElement>(null)
  const { entered } = useInView(rootRef)
  const [step, setStep] = useState(reducedMotion ? LAST : 0)
  const [picked, setPicked] = useState<number | null>(null)

  useEffect(() => {
    if (!entered || reducedMotion || step >= LAST) return
    const wait = step === 0 ? PACE.first : step < DIRECTIONS.length ? PACE.sketch : PACE.keep
    const id = window.setTimeout(() => setStep((s) => s + 1), wait)
    return () => window.clearTimeout(id)
  }, [entered, reducedMotion, step])

  const logoOn = step >= LAST

  return (
    <div ref={rootRef}>
      <ChapterHead phrase={t(chapters.bocetos.phrase)} lead={t(chapters.bocetos.lead)} />

      {/* Seis propuestas, a mano alzada */}
      <ol className="mx-auto grid max-w-[920px] grid-cols-3 gap-x-4 gap-y-8 md:grid-cols-6">
        {DIRECTIONS.map((d, i) => {
          const on = step > i
          const isPicked = picked === i
          return (
            <li key={d.name.es}>
              <button
                type="button"
                aria-pressed={isPicked}
                onClick={() => setPicked(isPicked ? null : i)}
                className="group flex w-full flex-col items-center rounded-2xl p-2 outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                <span className={`block aspect-square w-[74%] transition-transform duration-500 ease-expo ${isPicked ? 'scale-110' : 'group-hover:scale-105'}`}>
                  <Strokes paths={d.paths} accent={d.accent} on={on} />
                </span>
                <span className={`mt-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${isPicked ? 'text-paper' : 'text-paper/60 group-hover:text-paper/80'}`}>0{i + 1} {t(d.name)}</span>
                {isPicked && <span className="th-fade mt-1 text-center text-[13px] leading-snug text-paper/65 md:text-xs">{t(d.note)}</span>}
              </button>
            </li>
          )
        })}
      </ol>

      {/* Lo que se queda, de izquierda a derecha, hasta el logo oficial */}
      <div className="mx-auto mt-[clamp(3rem,2.5rem+2vw,4.5rem)] grid max-w-[980px] grid-cols-3 items-center gap-x-3 gap-y-10 md:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,2fr)] md:gap-4">
        {KEEPS.map((k, i) => {
          const on = step > DIRECTIONS.length + i
          const isMark = i === KEEPS.length - 1
          return (
            <div key={k.label.es} className="relative flex flex-col items-center">
              <span className={`grid h-14 w-full place-items-center transition-opacity duration-300 md:h-16 ${on ? 'opacity-100' : 'opacity-0'}`}>
                {isMark ? (
                  <span className="grid h-14 w-14 place-items-center rounded-xl bg-[#2a2d33] ring-1 ring-white/10">
                    <span className="block h-10 w-10"><Strokes paths={[]} accent={k.accent} on={on} width={5.6} /></span>
                  </span>
                ) : (
                  <span className="block h-14 w-14 md:h-16 md:w-16"><Strokes paths={k.paths} accent={k.accent} on={on} /></span>
                )}
              </span>
              <span className={`mt-3 text-center font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity duration-500 ${on ? 'text-paper/60' : 'opacity-0'}`}>{t(k.label)}</span>
              <span aria-hidden="true" className={`absolute -right-3 top-7 hidden text-paper/30 transition-opacity duration-500 md:block ${on ? 'opacity-100' : 'opacity-0'}`}>→</span>
            </div>
          )
        })}
        <figure className={`relative col-span-3 flex flex-col items-center md:col-span-1 transition-[opacity,transform,filter] duration-1000 ease-expo ${logoOn ? 'scale-100 opacity-100 blur-0' : 'scale-95 opacity-0 blur-sm'}`}>
          <span role="img" aria-label="Vaho" className="flex items-center drop-shadow-[0_0_30px_rgba(217,179,106,0.35)]">
            <VahoMark className="h-[clamp(4rem,3rem+3vw,6rem)] w-[clamp(4rem,3rem+3vw,6rem)]" />
            <span aria-hidden="true" className="-ml-1 text-[clamp(3rem,2.2rem+2.4vw,4.6rem)] font-semibold lowercase leading-none tracking-[-0.03em] text-paper">vaho</span>
          </span>
          <figcaption className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-paper/60">{t({ es: 'El logo oficial', en: 'The official logo' })}</figcaption>
        </figure>
      </div>
    </div>
  )
}
