import type { L } from '@/lib/i18n'

/** Los proyectos de Barberlytics con caso propio (/proyectos/barberlytics/[parte]) */
export interface BarberlyticsPart {
  slug: 'thema' | 'reserva' | 'plataforma' | 'clipper'
  /** Su número dentro de Barberlytics («01») */
  index: string
  title: L
  /** Qué es, en pocas palabras */
  what: L
}

/** En el orden del índice de Barberlytics; los usan ese índice y el menú «Trabajo» */
export const BARBERLYTICS_PARTS: readonly BarberlyticsPart[] = [
  { slug: 'thema', index: '01', title: { es: 'Vaho', en: 'Vaho' }, what: { es: 'Sistema de diseño', en: 'Design system' } },
  { slug: 'reserva', index: '02', title: { es: 'Reserva en línea', en: 'Online booking' }, what: { es: 'Flujo de reserva', en: 'Booking flow' } },
  { slug: 'plataforma', index: '03', title: { es: 'Calendario', en: 'Calendar' }, what: { es: 'El calendario, en el centro', en: 'The calendar, at the center' } },
  { slug: 'clipper', index: '04', title: { es: 'Clipper', en: 'Clipper' }, what: { es: 'La IA y su identidad', en: 'The AI and its identity' } },
]

/** La ruta del caso de una parte */
export const partHref = (slug: BarberlyticsPart['slug']): string => `/proyectos/barberlytics/${slug}`
