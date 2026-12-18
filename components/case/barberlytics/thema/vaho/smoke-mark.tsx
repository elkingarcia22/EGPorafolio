'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { VAHO_GOLD, VAHO_STROKE } from './vaho-logo'
import { MARK_POINTS, SMOKE_MARK_FRAGMENT, SMOKE_MARK_VERTEX } from './smoke-mark-shader'

/** Lo que tarda el humo en volverse la V, en segundos de animación. */
const FORM_SECONDS = 2.1
/** Si el navegador se atasca, cada cuadro avanza como mucho esto: la entrada no se salta trozos. */
const MAX_STEP = 0.05
const MAX_DPR = 1.5
/** El lienzo del logo mide 64. */
const MARK_UNITS = 64

type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb
const COLORS = { from: rgb(VAHO_GOLD.from), via: rgb(VAHO_GOLD.via), to: rgb(VAHO_GOLD.to) }

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

function build(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [
    [gl.VERTEX_SHADER, SMOKE_MARK_VERTEX],
    [gl.FRAGMENT_SHADER, SMOKE_MARK_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

/** Media V en puntos, del rizo izquierdo al vértice, leída del propio trazo del logo. */
function sampleHalf(path: SVGPathElement): Float32Array {
  const half = path.getTotalLength() / 2
  return Float32Array.from(
    Array.from({ length: MARK_POINTS }, (_, i) => path.getPointAtLength((half * i) / (MARK_POINTS - 1))).flatMap(({ x, y }) => [x, y]),
  )
}

interface SmokeMarkProps {
  /** El contenedor del logo que hay que formar: de su SVG salen el sitio, el tamaño y el trazo. */
  target: RefObject<HTMLElement | null>
  /** El humo ya es la V. También se llama si no hay WebGL: la entrada sigue sin él. */
  onFormed: () => void
}

/**
 * Humo que se condensa hasta ser la V de Vaho (traído de la portada de su documentación).
 * Llena a su padre y acaba exactamente donde está el logo.
 */
export function SmokeMark({ target, onFormed }: SmokeMarkProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const formed = useRef(onFormed)
  useEffect(() => {
    formed.current = onFormed
  }, [onFormed])

  useEffect(() => {
    const node = canvas.current
    const svg = target.current?.querySelector('svg')
    const path = svg?.querySelector('path')
    const gl = node?.getContext('webgl', { antialias: false, premultipliedAlpha: false })
    const program = gl ? build(gl) : null
    if (!node || !svg || !path || !gl || !program) {
      formed.current()
      return
    }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

    const at = (name: string) => gl.getUniformLocation(program, name)
    const u = { center: at('center'), unit: at('unit'), height: at('height'), time: at('time'), progress: at('progress') }
    gl.uniform1f(at('halfStroke'), VAHO_STROKE / 2)
    gl.uniform2fv(at('path'), sampleHalf(path))
    gl.uniform3fv(at('colorFrom'), COLORS.from)
    gl.uniform3fv(at('colorVia'), COLORS.via)
    gl.uniform3fv(at('colorTo'), COLORS.to)

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    let frame = 0
    let elapsed = 0
    let last = performance.now()
    const draw = (now: number) => {
      elapsed += Math.min((now - last) / 1000, MAX_STEP)
      last = now
      // El sitio se mide en cada cuadro: la letra puede llegar tarde y mover el logo.
      const box = node.getBoundingClientRect()
      const mark = svg.getBoundingClientRect()
      const width = Math.max(1, Math.round(box.width * dpr))
      const height = Math.max(1, Math.round(box.height * dpr))
      if (node.width !== width || node.height !== height) {
        node.width = width
        node.height = height
        gl.viewport(0, 0, width, height)
      }
      const progress = easeInOut(Math.min(elapsed / FORM_SECONDS, 1))
      gl.uniform2f(u.center, (mark.left + mark.width / 2 - box.left) * dpr, (mark.top + mark.height / 2 - box.top) * dpr)
      gl.uniform1f(u.unit, (mark.width / MARK_UNITS) * dpr)
      gl.uniform1f(u.height, height)
      gl.uniform1f(u.time, elapsed)
      gl.uniform1f(u.progress, progress)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (progress < 1) frame = requestAnimationFrame(draw)
      else formed.current()
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [target])

  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
}
