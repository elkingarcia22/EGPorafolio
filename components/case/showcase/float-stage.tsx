'use client'

import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/motion'
import { isPortrait, ShowcaseFrame, stageBoxHeight, StageGlow, type StageProps } from './shared'

/**
 * Dónde flota cada pantalla secundaria (escritorio): posición, ancho (apaisada / de teléfono),
 * profundidad y giro. La principal va al centro, al frente.
 */
const SLOTS = [
  { pos: { left: '5%', top: '3%' }, width: { land: '28%', port: '12%' }, z: 120, rotate: 14 },
  { pos: { right: '4%', bottom: '5%' }, width: { land: '30%', port: '13%' }, z: 200, rotate: -12 },
  { pos: { left: '10%', bottom: '-2%' }, width: { land: '21%', port: '10%' }, z: 60, rotate: 9 },
] as const
/** Teléfono: solo dos secundarias, asomando por las esquinas */
const SLOTS_NARROW = [
  { pos: { left: '0%', top: '0%' }, width: { land: '42%', port: '24%' }, z: 50, rotate: 8 },
  { pos: { right: '0%', bottom: '2%' }, width: { land: '44%', port: '25%' }, z: 90, rotate: -8 },
] as const
/** Inclinación del conjunto: al entrar en pantalla y ya asentado */
const TILT = { from: { x: 24, y: -16 }, to: { x: 6, y: -6 } }
/** Cuánto sigue el conjunto al puntero (grados) */
const POINTER_TILT = 5

/**
 * Pantallas flotantes en 3D (Objetivos): la principal al centro en perspectiva y las demás a
 * distinta profundidad. Con el scroll el conjunto se endereza y cada una se mueve a su ritmo; en
 * escritorio también se inclina hacia el puntero.
 */
export function FloatStage({ screens, narrow, reducedMotion, height, lazy = false }: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const [main, ...rest] = screens
  const slots = narrow ? SLOTS_NARROW : SLOTS
  const floating = rest.slice(0, slots.length)

  useEffect(() => {
    const root = rootRef.current
    const rig = rigRef.current
    const tilt = tiltRef.current
    if (!root || !rig || !tilt || reducedMotion) return
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const scrub = { trigger: root, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
      gsap.fromTo(rig, { rotateX: TILT.from.x, rotateY: TILT.from.y, y: 80 }, { rotateX: TILT.to.x, rotateY: TILT.to.y, y: -40, ease: 'none', scrollTrigger: scrub })
      q('[data-sc-parallax]').forEach((el, i) => {
        gsap.fromTo(el, { yPercent: 18 + i * 10 }, { yPercent: -22 - i * 14, ease: 'none', scrollTrigger: { ...scrub, scrub: 0.9 } })
      })
      gsap.from(q('[data-sc-screen]'), { autoAlpha: 0, scale: 0.9, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 80%', once: true } })
    }, root)

    if (narrow) return () => ctx.revert()
    const toX = gsap.quickTo(tilt, 'rotationX', { duration: 0.8, ease: 'power3.out' })
    const toY = gsap.quickTo(tilt, 'rotationY', { duration: 0.8, ease: 'power3.out' })
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      toY(((e.clientX - r.left) / r.width - 0.5) * POINTER_TILT * 2)
      toX(-((e.clientY - r.top) / r.height - 0.5) * POINTER_TILT * 2)
    }
    const onLeave = () => {
      toX(0)
      toY(0)
    }
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', onLeave)
    return () => {
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      ctx.revert()
    }
  }, [reducedMotion, narrow])

  const mainPortrait = isPortrait(main)
  return (
    <div ref={rootRef} className="relative mx-auto [perspective:2200px]" style={{ height: stageBoxHeight({ narrow, height }) }}>
      <StageGlow />
      <div ref={rigRef} className="absolute inset-0 [transform-style:preserve-3d]" style={reducedMotion ? { transform: `rotateX(${TILT.to.x}deg) rotateY(${TILT.to.y}deg)` } : undefined}>
        <div ref={tiltRef} className="absolute inset-0 [transform-style:preserve-3d]">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: mainPortrait ? (narrow ? '44%' : '24%') : narrow ? '88%' : '64%' }}>
            <ShowcaseFrame screen={main} priority={!lazy} />
          </div>
          {floating.map((screen, i) => {
            const slot = slots[i]
            return (
              <div
                key={screen.src}
                className="absolute [transform-style:preserve-3d]"
                style={{ ...slot.pos, width: isPortrait(screen) ? slot.width.port : slot.width.land, transform: `translateZ(${slot.z}px) rotateY(${slot.rotate}deg)` }}
              >
                <div data-sc-parallax>
                  <div className="showcase-float" style={{ animationDelay: `${i * -2.2}s`, animationDuration: `${7 + i * 1.5}s` }}>
                    <ShowcaseFrame screen={screen} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
