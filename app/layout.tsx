import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { LocaleProvider } from '@/lib/i18n'
import { A11yProvider } from '@/lib/a11y'
import { SmoothScroll } from '@/components/providers/smooth-scroll'
import { SiteHeader } from '@/components/ui/site-header'
import { Cursor } from '@/components/ui/cursor'
import { PaletteRoute } from '@/components/ui/palette-route'
import { TransitionOverlay } from '@/components/transition/page-transition'

// Jost: geométrica tipo Futura, como la hoja de vida.
// Fuentes servidas desde el propio sitio: el build no depende de Google Fonts.
const display = localFont({
  src: './fonts/jost.woff2',
  weight: '100 900',
  variable: '--font-display',
  display: 'swap',
})

const mono = localFont({
  src: './fonts/jetbrains-mono.woff2',
  weight: '100 800',
  variable: '--font-mono',
  display: 'swap',
})

// Caveat: letra a mano para los bocetos de los casos (tableros tipo Miro).
const hand = localFont({
  src: './fonts/caveat.woff2',
  weight: '400 700',
  variable: '--font-hand',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Elkin Garcia — Design Engineer · Producto con IA',
  description:
    'Portafolio de Elkin Garcia: Design Engineer. De ideas desconectadas a producto: investigación, diseño, sistemas y productos construidos con IA.',
  authors: [{ name: 'Elkin Garcia' }],
  // En el iPhone el navegador convierte por su cuenta teléfonos, fechas y direcciones en enlaces
  // (y les añade atributos) antes de que React tome la página: eso rompe la hidratación. Los
  // enlaces de contacto del sitio ya están hechos a mano.
  formatDetection: { telephone: false, date: false, email: false, address: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0b0d',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-tone="dark" className={`${display.variable} ${mono.variable} ${hand.variable}`}>
      <body>
        <LocaleProvider>
          <A11yProvider>
            <a
              href="#main"
              className="sr-only-focusable fixed left-4 top-4 z-[90] bg-signal px-4 py-2 text-on-signal"
            >
              Saltar al contenido / Skip to content
            </a>
            <SmoothScroll />
            <SiteHeader />
            {/* overflow-x: clip (no hidden): recorta adornos que sobresalgan de lado sin crear un
                contenedor de scroll, así los paneles sticky siguen funcionando y en el teléfono la
                página no se puede arrastrar hacia los lados. */}
            <main id="main" className="overflow-x-clip">
              {children}
            </main>
            <TransitionOverlay />
            <Cursor />
            <PaletteRoute />
            <div className="grain" aria-hidden="true" />
          </A11yProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
