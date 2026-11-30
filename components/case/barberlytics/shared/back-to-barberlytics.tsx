'use client'

import { ToneSection } from '@/components/ui/tone-section'
import { TransitionLink } from '@/components/transition/page-transition'
import { useLocale } from '@/lib/i18n'
import { BARBERLYTICS_BACK } from './back-link'

/**
 * El cierre de cada proyecto de Barberlytics, igual en los cuatro: un hilo baja hasta el nodo de
 * Barberlytics (su logo, con el halo del color del proyecto) y lleva de vuelta a los otros.
 */
export function BackToBarberlytics() {
  const { t } = useLocale()
  return (
    <ToneSection tone="dark" className="px-[var(--gutter)] pb-[clamp(5rem,3rem+8vw,10rem)] pt-[clamp(3rem,2rem+4vw,6rem)]">
      <TransitionLink href={BARBERLYTICS_BACK.href} transitionLabel="Barberlytics" className="group mx-auto flex max-w-[760px] flex-col items-center text-center outline-none">
        <span aria-hidden="true" className="h-[clamp(4rem,3rem+4vw,7rem)] w-px bg-gradient-to-b from-white/0 via-white/25 to-white/60" />
        <span className="relative mt-2 grid h-24 w-24 place-items-center">
          <span aria-hidden="true" className="absolute inset-[-30%] rounded-full bg-[radial-gradient(circle,rgb(var(--signal)/0.4),transparent_70%)] opacity-60 blur-2xl transition-opacity duration-700 group-hover:opacity-100" />
          <span aria-hidden="true" className="absolute inset-0 animate-[nav-node-ping_2.8s_cubic-bezier(0,0,.2,1)_infinite] rounded-full border border-signal/50" />
          <span className="relative grid h-20 w-20 place-items-center rounded-full border border-white/15 bg-[rgb(var(--void))] shadow-[0_0_0_6px_rgb(var(--signal)/0.12),0_0_40px_6px_rgb(var(--signal)/0.3)] transition-transform duration-700 ease-expo group-hover:scale-105">
            {/* eslint-disable-next-line @next/next/no-img-element -- el logo vectorial de la marca, sin optimizar */}
            <img src="/cases/barberlytics/logo-gold-paper.svg" alt="" className="h-auto w-14" />
          </span>
        </span>
        <p className="mono-label mt-8 text-paper/55">{t({ es: 'Volver a Barberlytics', en: 'Back to Barberlytics' })}</p>
        <p className="mt-4 text-balance text-[clamp(2.2rem,1rem+4.4vw,5rem)] font-light leading-[0.95] tracking-tight transition-transform duration-700 ease-expo group-hover:-translate-y-1">
          {t({ es: 'Ver los otros proyectos', en: 'See the other projects' })}
        </p>
        <span aria-hidden="true" className="mt-8 grid h-12 w-12 place-items-center rounded-full border border-white/15 text-lg transition-[transform,border-color,background-color] duration-500 ease-expo group-hover:rotate-45 group-hover:border-white/40 group-hover:bg-white/[0.06]">
          ↗
        </span>
      </TransitionLink>
    </ToneSection>
  )
}
