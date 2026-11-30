'use client'

import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '@/lib/motion'
import { useA11y } from '@/lib/a11y'

/** Dónde va la punta de la fibra mientras se desliza (fracción de la pantalla): más arriba = empieza más tarde */
const HEAD_AT = 0.45
/** Separación mínima entre la fibra y el texto que rodea (px) */
const TEXT_GAP = 90
/** Cuánto se abre la fibra hacia el costado (fracción del ancho): más, más amplia la curva */
const OPEN = 0.1
/** Margen mínimo con el borde (px) */
const EDGE = 16
/** Cuánto baja la fibra al salir de un nodo cuya etiqueta queda del lado hacia el que se abre (px) */
const EXIT_DROP = 90
/** Holgura extra con el borde de la pantalla (px) */
const SWAY = 26
/** Cada cuánto se vuelve a medir mientras la fibra se tiende (ms) */
const REMEASURE_LIVE_MS = 350
/** Espera antes de volver a medir cuando el contenido cambia de alto (ms) */
const REMEASURE_MS = 200
/** Pantallas angostas: la fibra no cruza el contenido, sale por debajo de la sección de origen */
const NARROW_QUERY = '(max-width: 767px)'
/** Lo que la fibra no debe cruzar en el teléfono: textos, pantallas, gráficos, botones */
const CONTENT_SELECTOR = 'p, h1, h2, h3, h4, h5, li, img, figure, video, iframe, button, blockquote, [role="img"]'
/** Puntos de la curva que se revisan contra el contenido */
const CROSS_SAMPLES = 48
/** Cerca de sus dos nodos la fibra sí puede tocar su propia etiqueta (px) */
const NODE_CLEARANCE = 36
/** Margen alrededor de la fibra donde se pinta su halo (px): más que el desenfoque, para no recortarlo */
const GLOW_PAD = 24

interface Point {
  x: number
  y: number
}

/** Hacia qué costado se abre la fibra ('down': baja en una S suave, sin abrirse, desde una esquina hasta el nodo) */
type FiberSide = 'left' | 'right' | 'down'

/** Zona del texto que la fibra rodea, en coordenadas del contenedor */
interface TextBox {
  left: number
  right: number
  bottom: number
}

/**
 * Recorrido de la fibra: dos curvas largas y continuas, sin quiebres. La
 * primera sale del nodo de origen casi en horizontal y se abre amplia hacia
 * el costado del texto; la segunda baja recogiéndose hacia el centro y cae,
 * con un giro corto, sobre el nodo de destino: abierta arriba, cerrada abajo.
 */
function fiberPath(start: Point, end: Point, box: TextBox, width: number, toward: FiberSide): string {
  if (toward === 'down') {
    // Cae vertical desde el origen y entra vertical al nodo: una S larga y tranquila.
    const drop = end.y - start.y
    return `M${start.x},${start.y} C${start.x},${start.y + drop * 0.55} ${end.x},${end.y - drop * 0.55} ${end.x},${end.y}`
  }
  // Hacia la derecha es el mismo trazo en espejo: se calcula como si fuera a la izquierda y se refleja.
  const flip = toward === 'right'
  const mx = (x: number) => (flip ? width - x : x)
  const a = { x: mx(start.x), y: start.y }
  const b = { x: mx(end.x), y: end.y }
  const text = flip ? { left: width - box.right, right: width - box.left, bottom: box.bottom } : box
  // Punto más al costado: bien abierto respecto del texto, sin salirse de la pantalla.
  const open = Math.max(TEXT_GAP, width * OPEN)
  const side = Math.max(EDGE + SWAY, Math.min(text.left - open, a.x - open))
  // Arriba abre amplio; el punto de giro queda a media altura del texto para cerrar antes al bajar.
  const turn = { x: side, y: a.y + (text.bottom - a.y) * 0.5 }
  // En el punto de giro la fibra va justo hacia abajo (tangente vertical en ambos tramos): sin quiebres.
  const down = b.y - turn.y
  const p = (x: number, y: number) => `${mx(x)},${y}`
  return [
    `M${p(a.x, a.y)}`,
    // Sale casi en horizontal y se abre en un arco amplio hasta el costado.
    // Hacia la derecha el texto de la etiqueta queda a ese lado: la fibra primero baja y luego se
    // abre por debajo del texto, en curva (no en horizontal por encima de él).
    flip
      ? `C${p(a.x, a.y + EXIT_DROP)} ${p(side, a.y + (turn.y - a.y) * 0.3)} ${p(turn.x, turn.y)}`
      : `C${p(a.x - (a.x - side) * 0.9, a.y)} ${p(side, a.y + (turn.y - a.y) * 0.3)} ${p(turn.x, turn.y)}`,
    // Baja y se va recogiendo hacia el centro de a poco, hasta caer sobre el nodo desde arriba.
    `C${p(side, turn.y + down * 0.4)} ${p(b.x - Math.min(40, (b.x - side) * 0.1), b.y - down * 0.45)} ${p(b.x, b.y)}`,
  ].join(' ')
}

/**
 * Fibra entre secciones: une el elemento `data-fiber-from="<id>"` (p. ej. el
 * nodo de una etiqueta) con el `data-fiber-to="<id>"` de la siguiente. Se tiende con el scroll —su punta
 * brillante va un poco por debajo del centro de la pantalla— y, ya completa,
 * la recorren impulsos. Rodea el texto por un costado, como una conexión de la
 * red, en vez de un hilo recto.
 */
interface SectionFiberProps {
  /** Nombre de la conexión: une `data-fiber-from` con `data-fiber-to` del mismo nombre */
  id: string
  /** costado hacia el que se abre la curva (por defecto, la izquierda) */
  side?: FiberSide
  /**
   * En el teléfono, la fibra sale del borde inferior de la sección de origen y baja recta al nodo
   * de destino, sin pasar sobre gráficos ni textos (por defecto, sí, cuando la curva pisaría
   * contenido; con 'always', siempre). Con 'curve' (por defecto), sale del centro del borde inferior
   * de la sección de origen y baja en una S hasta el nodo. En pantallas anchas no cambia.
   */
  narrowFromBelow?: boolean | 'always' | 'curve'
  /** Solo en el teléfono: en pantallas anchas la fibra no se dibuja (allí la conexión es otra) */
  narrowOnly?: boolean
  /**
   * Sale del `data-fiber-from` de este otro nombre (y no del propio): así una fibra nueva parte del
   * mismo origen que otra, p. ej. de la portada de un caso hasta su vitrina.
   */
  from?: string
  /**
   * Sale del centro del borde inferior de la pieza de origen (la más grande que no contiene el
   * destino, p. ej. toda la portada de un caso), en cualquier pantalla: así baja sin cruzar sus textos.
   */
  startBelow?: boolean
  children: React.ReactNode
}

export function SectionFiber({ id, side = 'left', narrowFromBelow = 'curve', narrowOnly = false, from: fromId, startBelow = false, children }: SectionFiberProps) {
  const { reducedMotion } = useA11y()
  const wrapRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const baseRef = useRef<SVGPathElement>(null)
  const drawnRef = useRef<SVGPathElement>(null)
  const glowRef = useRef<SVGPathElement>(null)
  const pulseRef = useRef<SVGPathElement>(null)
  const headRef = useRef<SVGGElement>(null)
  const gradientRef = useRef<SVGLinearGradientElement>(null)
  const glowFilterRef = useRef<SVGFilterElement>(null)
  const pulseFilterRef = useRef<SVGFilterElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const svg = svgRef.current
    const base = baseRef.current
    const drawn = drawnRef.current
    const pulse = pulseRef.current
    const head = headRef.current
    if (!wrap || !svg || !base || !drawn || !pulse || !head) return
    let from: Point = { x: 0, y: 0 }
    let to: Point = { x: 0, y: 0 }
    let total = 0
    let lastMeasure = 0

    const centerOf = (selector: string, atEnd = false): Point | null => {
      const el = wrap.querySelector(selector)
      if (!el) return null
      const box = wrap.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      // La fibra que SALE de una parte fija (sticky, `data-sticky-end`) parte de donde queda ese
      // punto al final del recorrido, cuando la parte fija se suelta. La que LLEGA, de su inicio.
      const sticky = el.closest('[data-sticky-end]')
      const track = sticky?.parentElement
      let settle = 0
      if (sticky && track) {
        const t = track.getBoundingClientRect()
        const k = sticky.getBoundingClientRect()
        // Se mide con la parte fija en cualquier punto del recorrido: se lleva al final o al inicio.
        settle = atEnd ? t.bottom - k.bottom : t.top - k.top
      }
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top + settle }
    }

    const show = (p: number) => {
      // Sin trazo (fibra solo del teléfono, vista en pantalla ancha): no hay nada que mostrar.
      if (total === 0) {
        head.style.opacity = '0'
        pulse.style.opacity = '0'
        return
      }
      drawn.style.strokeDashoffset = String(1 - p)
      if (glowRef.current) glowRef.current.style.strokeDashoffset = String(1 - p)
      const point = drawn.getPointAtLength(total * p)
      head.setAttribute('transform', `translate(${point.x} ${point.y})`)
      head.style.opacity = p > 0.005 && p < 0.995 ? '1' : '0'
      // Completa: los impulsos la recorren.
      pulse.style.opacity = p >= 0.995 ? '1' : '0'
    }

    /**
     * El punto de donde sale la fibra. Un `data-fiber-start` tiene prioridad sobre `data-fiber-from`:
     * permite que otra pieza (p. ej. la vitrina del producto bajo la portada) tome la salida sin tocar
     * el origen de siempre.
     */
    const sourceSelector = () => {
      if (fromId) return `[data-fiber-from="${fromId}"]`
      return wrap.querySelector(`[data-fiber-start="${id}"]`) ? `[data-fiber-start="${id}"]` : `[data-fiber-from="${id}"]`
    }

    const narrowQuery = window.matchMedia(NARROW_QUERY)
    /** En el teléfono: el borde inferior de la sección donde nace la fibra (si no contiene el destino) */
    const belowSource = (): number | null => {
      if (!narrowFromBelow || !narrowQuery.matches) return null
      const source = wrap.querySelector(sourceSelector())
      const target = wrap.querySelector(`[data-fiber-to="${id}"]`)
      // El capítulo entero (no una sección anidada dentro de él); si no hay capítulo, la sección.
      const section = source?.closest('[data-chapter]') ?? source?.closest('section')
      if (!section || !target || section.contains(target)) return null
      return section.getBoundingClientRect().bottom - wrap.getBoundingClientRect().top
    }

    /** En el teléfono, modo 'curve': el centro del borde inferior de la sección de origen (si no contiene el destino) */
    const belowCenter = (): Point | null => {
      if (narrowFromBelow !== 'curve' || !narrowQuery.matches) return null
      const source = wrap.querySelector(sourceSelector())
      const target = wrap.querySelector(`[data-fiber-to="${id}"]`)
      if (!source || !target) return null
      // La pieza entera de donde sale (no una caja anidada): el capítulo, la sección de tono o la
      // sección; la primera que no contenga también el destino.
      const section = [source.closest('[data-chapter]'), source.closest('[data-section-tone]'), source.closest('section')].find(
        (el): el is Element => !!el && !el.contains(target),
      )
      if (!section) return null
      const box = wrap.getBoundingClientRect()
      const r = section.getBoundingClientRect()
      return { x: r.left + r.width / 2 - box.left, y: r.bottom - box.top }
    }

    /** `startBelow`: el centro del borde inferior del bloque más grande que contiene el origen pero no el destino */
    const outerBottomCenter = (): Point | null => {
      const source = wrap.querySelector(sourceSelector())
      const target = wrap.querySelector(`[data-fiber-to="${id}"]`)
      if (!source || !target) return null
      let block: Element | null = null
      for (let el = source.parentElement; el && el !== wrap && !el.contains(target); el = el.parentElement) {
        if (el.matches('section, header, [data-section-tone], [data-chapter]')) block = el
      }
      if (!block) return null
      const box = wrap.getBoundingClientRect()
      const r = block.getBoundingClientRect()
      return { x: r.left + r.width / 2 - box.left, y: r.bottom - box.top }
    }

    /** ¿La curva pasa por encima de un texto, una pantalla o un gráfico? (coordenadas del contenedor) */
    const crossesContent = (d: string, a: Point, b: Point): boolean => {
      drawn.setAttribute('d', d)
      const length = drawn.getTotalLength()
      const box = wrap.getBoundingClientRect()
      const source = wrap.querySelector(sourceSelector())
      const target = wrap.querySelector(`[data-fiber-to="${id}"]`)
      const rects = Array.from(wrap.querySelectorAll(CONTENT_SELECTOR))
        .filter((el) => !svg.contains(el) && !(source && el.contains(source)) && !(target && el.contains(target)))
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0)
        .map((r) => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }))
      for (let i = 1; i < CROSS_SAMPLES; i++) {
        const pt = drawn.getPointAtLength((length * i) / CROSS_SAMPLES)
        if (Math.hypot(pt.x - a.x, pt.y - a.y) < NODE_CLEARANCE || Math.hypot(pt.x - b.x, pt.y - b.y) < NODE_CLEARANCE) continue
        if (rects.some((r) => pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom)) return true
      }
      return false
    }

    const measure = () => {
      if (narrowOnly && !narrowQuery.matches) {
        ;[base, drawn, pulse, glowRef.current].forEach((path) => path?.setAttribute('d', ''))
        total = 0
        return
      }
      const a = centerOf(sourceSelector(), true)
      const b = centerOf(`[data-fiber-to="${id}"]`)
      if (!a || !b) return
      from = a
      to = b
      svg.setAttribute('viewBox', `0 0 ${wrap.clientWidth} ${wrap.clientHeight}`)
      // El texto que la fibra rodea; si no hay, se supone un bloque centrado.
      const around = wrap.querySelector(`[data-fiber-around="${id}"]`)
      const box = wrap.getBoundingClientRect()
      const r = around?.getBoundingClientRect()
      const text: TextBox = r
        ? { left: r.left - box.left, right: r.right - box.left, bottom: r.bottom - box.top }
        : { left: from.x - wrap.clientWidth / 3, right: from.x + wrap.clientWidth / 3, bottom: (from.y + to.y) / 2 }
      let d = fiberPath(from, to, text, wrap.clientWidth, side)
      // En el teléfono, si la curva pisa contenido (o siempre, con 'always'): sale por debajo del
      // capítulo de origen y baja recta hasta el nodo de destino.
      const outer = startBelow ? outerBottomCenter() : null
      const center = outer ? null : belowCenter()
      const below = outer || center ? null : belowSource()
      if (outer && outer.y < b.y) {
        // Del centro de abajo de la pieza de origen, una S hasta el nodo: no cruza sus textos.
        from = outer
        d = fiberPath(from, to, text, wrap.clientWidth, 'down')
      } else if (center && center.y < b.y) {
        // Del centro de abajo de la sección, una S larga hasta el nodo.
        from = center
        d = fiberPath(from, to, text, wrap.clientWidth, 'down')
      } else if (below !== null && below < b.y && (narrowFromBelow === 'always' || crossesContent(d, a, b))) {
        from = { x: b.x, y: below }
        d = `M${from.x},${from.y} L${to.x},${to.y}`
      }
      ;[base, drawn, pulse, glowRef.current].forEach((path) => path?.setAttribute('d', d))
      // El degradado va de arriba abajo en coordenadas de la página, no de la caja de la línea: una
      // fibra recta y vertical (la del teléfono) tiene caja de ancho cero y, medido sobre ella, el
      // degradado no se pinta y la fibra quedaba sin brillo.
      const gradient = gradientRef.current
      if (gradient) {
        gradient.setAttribute('y1', String(Math.min(from.y, to.y)))
        gradient.setAttribute('y2', String(Math.max(from.y, to.y)))
      }
      // Lo mismo con el halo y el brillo de los impulsos: su zona se fija alrededor de la fibra (si
      // se midiera sobre su caja, en la recta vertical no se verían).
      const area = drawn.getBBox()
      ;[glowFilterRef.current, pulseFilterRef.current].forEach((filter) => {
        filter?.setAttribute('x', String(area.x - GLOW_PAD))
        filter?.setAttribute('y', String(area.y - GLOW_PAD))
        filter?.setAttribute('width', String(area.width + GLOW_PAD * 2))
        filter?.setAttribute('height', String(area.height + GLOW_PAD * 2))
      })
      total = drawn.getTotalLength()
    }
    measure()

    if (reducedMotion) {
      show(1)
      return
    }
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrap,
        start: () => `top+=${from.y} ${HEAD_AT * 100}%`,
        end: () => `top+=${to.y} ${HEAD_AT * 100}%`,
        scrub: 0.5,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onUpdate: (self) => {
          // Mientras se tiende, se vuelve a medir de vez en cuando: lo que la rodea pudo terminar de
          // entrar (piezas que aterrizan con transformaciones) después de la primera medida.
          const now = performance.now()
          if (now - lastMeasure > REMEASURE_LIVE_MS) {
            lastMeasure = now
            measure()
          }
          show(self.progress)
        },
        onRefresh: (self) => show(self.progress),
      })
    }, wrap)
    // Si el contenido cambia de alto después de medir (fuentes, imágenes, un «Leer más»), se vuelve a
    // medir: si no, la fibra queda apuntando a donde estaban los nodos antes.
    let lastHeight = wrap.clientHeight
    let pending = 0
    const ro = new ResizeObserver(() => {
      if (Math.abs(wrap.clientHeight - lastHeight) < 2) return
      lastHeight = wrap.clientHeight
      window.clearTimeout(pending)
      pending = window.setTimeout(() => ScrollTrigger.refresh(), REMEASURE_MS)
    })
    ro.observe(wrap)
    const onNarrowChange = () => ScrollTrigger.refresh()
    narrowQuery.addEventListener('change', onNarrowChange)
    return () => {
      narrowQuery.removeEventListener('change', onNarrowChange)
      ro.disconnect()
      window.clearTimeout(pending)
      ctx.revert()
    }
  }, [reducedMotion, id, side, narrowFromBelow, narrowOnly, fromId, startBelow])

  return (
    <div ref={wrapRef} className="relative">
      {/* Detrás del contenido: la fibra pasa por debajo de los textos, no por encima */}
      <svg ref={svgRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient ref={gradientRef} id={`section-fiber-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="white" stopOpacity="0.7" />
            <stop offset="0.5" stopColor="white" stopOpacity="0.35" />
            <stop offset="1" stopColor="white" stopOpacity="0.7" />
          </linearGradient>
          <filter ref={glowFilterRef} id={`section-fiber-glow-${id}`} filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <filter ref={pulseFilterRef} id={`section-fiber-pulse-${id}`} filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="white" />
          </filter>
        </defs>
        {/* Rastro tenue de toda la conexión */}
        <path ref={baseRef} fill="none" stroke="white" strokeOpacity={0.06} strokeWidth={1} />
        {/* Halo suave bajo lo ya conectado: la fibra brilla, no es solo una línea */}
        <path ref={glowRef} pathLength={1} strokeDasharray="1" strokeDashoffset={1} fill="none" stroke="white" strokeOpacity={0.12} strokeWidth={6} strokeLinecap="round" filter={`url(#section-fiber-glow-${id})`} />
        {/* Lo ya conectado */}
        <path ref={drawnRef} pathLength={1} strokeDasharray="1" strokeDashoffset={1} fill="none" stroke={`url(#section-fiber-${id})`} strokeWidth={1.2} strokeLinecap="round" />
        {/* Impulsos que la recorren cuando está completa */}
        <path
          ref={pulseRef}
          pathLength={1}
          strokeDasharray="0.05 0.95"
          fill="none"
          stroke="white"
          strokeWidth={2}
          strokeLinecap="round"
          filter={`url(#section-fiber-pulse-${id})`}
          className="opacity-0 transition-opacity duration-700 [animation:fiber-impulse_3.2s_cubic-bezier(.65,0,.35,1)_infinite]"
        />
        {/* Punta: una neurona que avanza buscando la siguiente */}
        <g ref={headRef} className="opacity-0 transition-opacity duration-300">
          <circle r={14} fill="white" fillOpacity={0.08} />
          <circle r={3} fill="white" style={{ filter: 'drop-shadow(0 0 6px white)' }} />
        </g>
      </svg>
      <div className="relative">{children}</div>
      <style>{'@keyframes fiber-impulse { from { stroke-dashoffset: 0.05 } to { stroke-dashoffset: -1 } }'}</style>
    </div>
  )
}
