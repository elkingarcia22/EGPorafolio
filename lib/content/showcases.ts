import type { L } from '@/lib/i18n'

/** Una pantalla del producto: la ruta, su tamaño real (para el encuadre) y qué muestra */
export interface ShowcaseScreen {
  src: string
  w: number
  h: number
  alt: L
}

/** Cómo se muestra el producto: cada caso tiene su propio diseño de vitrina */
export type ShowcaseVariant = 'float' | 'fan' | 'layers' | 'wipe' | 'calendar' | 'lineup' | 'voice'

/** La vitrina de un producto: la primera pantalla es la principal; las demás la acompañan */
export interface Showcase {
  variant: ShowcaseVariant
  screens: readonly [ShowcaseScreen, ...ShowcaseScreen[]]
}

const C = '/cases'

export const SHOWCASES = {
  objetivos: {
    // Pantallas flotantes en 3D
    variant: 'float',
    screens: [
      { src: `${C}/objetivos/resumen-limpia.webp`, w: 2000, h: 1250, alt: { es: 'Resumen de las metas comerciales del trimestre', en: 'Summary of the quarter’s sales goals' } },
      { src: `${C}/objetivos/alineacion-limpia.webp`, w: 2000, h: 1250, alt: { es: 'Mapa de alineación de objetivos entre áreas', en: 'Goal alignment map across teams' } },
      { src: `${C}/objetivos/ia-limpia.webp`, w: 2000, h: 1250, alt: { es: 'Análisis de los objetivos con IA', en: 'AI analysis of the goals' } },
      { src: `${C}/objetivos/ranking-limpia.webp`, w: 2000, h: 1250, alt: { es: 'Ranking de áreas por avance', en: 'Team ranking by progress' } },
    ],
  },
  encuestas: {
    // Abanico que se abre
    variant: 'fan',
    screens: [
      { src: `${C}/encuestas/res-heatmap.webp`, w: 2806, h: 1800, alt: { es: 'Mapa de calor de los resultados por área', en: 'Heat map of results by team' } },
      { src: `${C}/encuestas/res-ia.webp`, w: 2806, h: 1800, alt: { es: 'Lectura de los resultados con IA', en: 'AI reading of the results' } },
      { src: `${C}/encuestas/preview-preguntas.webp`, w: 2880, h: 1800, alt: { es: 'Vista previa de las preguntas de la encuesta', en: 'Preview of the survey questions' } },
      { src: `${C}/encuestas/res-enps.webp`, w: 1403, h: 900, alt: { es: 'Resultados de eNPS', en: 'eNPS results' } },
    ],
  },
  sellup: {
    // Capas isométricas que se separan
    variant: 'layers',
    screens: [
      { src: `${C}/sellup/app-tableros.jpg`, w: 1245, h: 952, alt: { es: 'Tableros de la operación comercial', en: 'Sales operation dashboards' } },
      { src: `${C}/sellup/app-cotizador.jpg`, w: 1372, h: 895, alt: { es: 'Cotizador', en: 'Quote builder' } },
      { src: `${C}/sellup/app-mapa-uso.jpg`, w: 1372, h: 895, alt: { es: 'Mapa de uso por cuenta', en: 'Usage map by account' } },
      { src: `${C}/sellup/app-ficha-empresa.jpg`, w: 1372, h: 895, alt: { es: 'Ficha de una empresa', en: 'Company profile' } },
    ],
  },
  thema: {
    // Cortina que cambia de tema y, con él, de página: portada, un componente, la marca y los colores
    variant: 'wipe',
    screens: [
      { src: `${C}/barberlytics/vaho-premium.webp`, w: 1400, h: 817, alt: { es: 'Portada de Vaho con el tema Premium', en: 'Vaho home in the Premium theme' } },
      { src: `${C}/barberlytics/vaho-thema.webp`, w: 1400, h: 817, alt: { es: 'El componente KpiCard con el tema Azul', en: 'The KpiCard component in the Blue theme' } },
      { src: `${C}/barberlytics/vaho-violet.webp`, w: 1400, h: 817, alt: { es: 'La página de la marca Vaho con el tema Violeta', en: 'The Vaho brand page in the Violet theme' } },
      { src: `${C}/barberlytics/vaho-emerald.webp`, w: 1400, h: 817, alt: { es: 'Colores y tokens con el tema Esmeralda', en: 'Colours and tokens in the Emerald theme' } },
    ],
  },
  plataforma: {
    // La agenda que se arma: la captura real y cada cita que llega en 3D a su horario
    variant: 'calendar',
    screens: [
      { src: `${C}/barberlytics/cal-color-service.webp`, w: 2000, h: 1250, alt: { es: 'La agenda del día, con cada servicio de su color', en: 'The day’s calendar, each service in its colour' } },
      { src: `${C}/barberlytics/platform-metrics.webp`, w: 2000, h: 1250, alt: { es: 'Métricas del negocio', en: 'Business metrics' } },
      { src: `${C}/barberlytics/cal-checkout.webp`, w: 2000, h: 1250, alt: { es: 'Cobro de una cita', en: 'Checking out an appointment' } },
      { src: `${C}/barberlytics/platform-clients.webp`, w: 2000, h: 1250, alt: { es: 'Clientes', en: 'Clients' } },
    ],
  },
  reserva: {
    // Los dispositivos en fila
    variant: 'lineup',
    screens: [
      { src: `${C}/barberlytics/booking-widget.webp`, w: 1600, h: 1000, alt: { es: 'Reserva dentro de la web de la barbería', en: 'Booking inside the barbershop’s website' } },
      { src: `${C}/barberlytics/booking-app-cover.webp`, w: 780, h: 1688, alt: { es: 'Reserva en el teléfono', en: 'Booking on a phone' } },
      { src: `${C}/barberlytics/booking-return.webp`, w: 780, h: 1688, alt: { es: 'Arma tu cita: servicio, barbero y hora', en: 'Build your appointment: service, barber and time' } },
      { src: `${C}/barberlytics/booking-tablet.webp`, w: 1600, h: 1000, alt: { es: 'Reserva en la tableta del local', en: 'Booking on the shop’s tablet' } },
    ],
  },
  clipper: {
    // Clipper hablando: el orbe con sus ondas, lo que dice palabra por palabra y su voz real
    variant: 'voice',
    screens: [
      { src: `${C}/barberlytics/clipper-screen.webp`, w: 2000, h: 1211, alt: { es: 'Clipper en la plataforma', en: 'Clipper in the platform' } },
      { src: `${C}/barberlytics/clipper-home.webp`, w: 780, h: 1688, alt: { es: 'Clipper en el teléfono', en: 'Clipper on a phone' } },
      { src: `${C}/barberlytics/clipper-action.webp`, w: 1040, h: 730, alt: { es: 'Una acción propuesta por Clipper', en: 'An action suggested by Clipper' } },
      { src: `${C}/barberlytics/clipper-thread.webp`, w: 780, h: 1688, alt: { es: 'Una conversación con Clipper', en: 'A conversation with Clipper' } },
    ],
  },
} satisfies Record<string, Showcase>

export type ShowcaseId = keyof typeof SHOWCASES
