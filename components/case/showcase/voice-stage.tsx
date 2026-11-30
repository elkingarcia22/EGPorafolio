'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ScrollTrigger } from '@/lib/motion'
import { useLocale } from '@/lib/i18n'
import { CLIPPER_CASE } from '@/lib/content/cases/barberlytics/clipper-case'
import { ClipperOrb } from '../barberlytics/clipper-orb'
import { AI } from '../barberlytics/clipper/clp-kit'
import { VoiceWaves, type WaveState } from '../barberlytics/clipper/clp-voice-waves'
import { ShowcaseFrame, stageBoxHeight, type StageProps } from './shared'

const VOICE = CLIPPER_CASE.voice
const GRADIENT = `linear-gradient(90deg,${AI.join(',')})`
/** La llamada grabada (scripts/clipper-voice.mjs) */
const AUDIO_DIR = '/cases/barberlytics'
/**
 * Con el scroll: en qué tramo del recorrido (0–1) Clipper saluda, escucha al cliente y responde.
 * Así, al deslizar, se ve hablar: las palabras se encienden a su ritmo.
 */
const SCRIPT = { greet: [0, 0.4], heard: [0.4, 0.58], reply: [0.62, 1] } as const
/** Con sonido: cada cuánto aparece una palabra de lo que pide el cliente, y cuánto «piensa» Clipper (ms) */
const HEARD_WORD_MS = 260
const THINK_MS = 900
/** Cuánto del escenario debe verse para que Clipper empiece a hablar */
const SPEAK_WHEN_VISIBLE = 0.55

type Line = 'greeting' | 'reply'
/** Por dónde va la conversación con sonido */
type Step = 'idle' | 'greeting' | 'heard' | 'think' | 'reply' | 'done'
interface Talk {
  /** Lo que se ve: qué dice Clipper ahora y hasta qué letra va */
  line: Line
  spoken: number
  /** Cuántas palabras del cliente se ven (0 = todavía no habla) */
  heard: number
  wave: WaveState
}

const words = (text: string) => {
  const parts = text.split(' ')
  return parts.map((w, k) => ({ w, at: parts.slice(0, k).reduce((n, p) => n + p.length + 1, 0) }))
}
const span = (p: number, [a, b]: readonly [number, number]) => Math.min(1, Math.max(0, (p - a) / (b - a)))

/**
 * Clipper hablando (Clipper): el orbe grande al centro con sus ondas de voz, y lo que dice en grande,
 * con las palabras que se encienden a medida que habla: saluda, el cliente pide su cita y Clipper
 * responde. Al llegar a esta parte habla solo, con su voz real; sin sonido, la conversación sigue al scroll.
 */
export function VoiceStage({ screens, narrow, reducedMotion, height }: StageProps) {
  const { t, locale } = useLocale()
  const rootRef = useRef<HTMLDivElement>(null)
  const greeting = t(VOICE.greeting)
  const reply = t(VOICE.reply)
  const heard = t(VOICE.heard).split(' ')
  const [talk, setTalk] = useState<Talk>(() =>
    reducedMotion ? { line: 'reply', spoken: reply.length, heard: heard.length, wave: 'idle' } : { line: 'greeting', spoken: -1, heard: 0, wave: 'idle' },
  )
  const audioRef = useRef<HTMLAudioElement | null>(null)
  /** En qué va la conversación con sonido, para retomarla donde quedó si se interrumpe */
  const stepRef = useRef<Step>('idle')
  const heardRef = useRef(0)
  const playingRef = useRef(false)
  const timersRef = useRef<number[]>([])
  const phones = screens.filter((s) => s.h > s.w * 1.3).slice(0, 2)

  // Con el scroll: la conversación avanza con el recorrido (mientras no haya empezado con sonido).
  useEffect(() => {
    const root = rootRef.current
    if (!root || reducedMotion) return
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: 'top 80%',
      end: 'bottom 40%',
      onUpdate: (self) => {
        if (stepRef.current !== 'idle') return
        const p = self.progress
        const inReply = p >= SCRIPT.reply[0]
        const text = inReply ? reply : greeting
        const share = inReply ? span(p, SCRIPT.reply) : span(p, SCRIPT.greet)
        const listening = p >= SCRIPT.heard[0] && !inReply
        setTalk({
          line: inReply ? 'reply' : 'greeting',
          spoken: share > 0 ? Math.floor(share * text.length) : -1,
          heard: Math.round(span(p, SCRIPT.heard) * heard.length),
          wave: listening ? 'listening' : share > 0 && share < 1 ? 'speaking' : p > SCRIPT.heard[1] && !inReply ? 'thinking' : 'idle',
        })
      },
    })
    return () => trigger.kill()
  }, [reducedMotion, greeting, reply, heard.length])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => {
      window.clearInterval(id)
      window.clearTimeout(id)
    })
    timersRef.current = []
  }, [])
  const later = useCallback((fn: () => void, ms: number, repeat = false) => {
    timersRef.current.push(repeat ? window.setInterval(fn, ms) : window.setTimeout(fn, ms))
  }, [])

  /** Pausa la conversación donde va (la frase queda a medias, sin ondas) para retomarla luego */
  const pause = useCallback(() => {
    if (!playingRef.current) return
    playingRef.current = false
    clearTimers()
    audioRef.current?.pause()
    setTalk((s) => ({ ...s, wave: 'idle' }))
  }, [clearTimers])

  /** Calla del todo y olvida la conversación (al salir de la página o cambiar de idioma) */
  const reset = useCallback(() => {
    pause()
    audioRef.current = null
    stepRef.current = 'idle'
    heardRef.current = 0
  }, [pause])

  /**
   * La conversación con sonido, desde donde quedó: saluda, el cliente pide su cita, Clipper piensa y
   * responde. Cada frase suena con la voz real y sus palabras se encienden al ritmo de la grabación.
   * `blocked`: el navegador no dejó sonar.
   */
  const play = useCallback(
    (blocked: () => void) => {
      if (playingRef.current || stepRef.current === 'done') return
      if (stepRef.current === 'idle') {
        stepRef.current = 'greeting'
        heardRef.current = 0
        setTalk({ line: 'greeting', spoken: -1, heard: 0, wave: 'idle' })
      }
      playingRef.current = true

      const say = (line: Line, text: string, next: Step) => {
        const audio = audioRef.current ?? new Audio(`${AUDIO_DIR}/clipper-voice-${line}-${locale === 'en' ? 'en' : 'es'}.mp3`)
        audioRef.current = audio
        const finish = () => {
          if (audioRef.current !== audio || !playingRef.current) return
          clearTimers()
          audioRef.current = null
          stepRef.current = next
          setTalk((s) => ({ ...s, spoken: text.length, wave: 'idle' }))
          advance()
        }
        audio.onplaying = () => {
          clearTimers()
          later(() => {
            if (audio.duration) setTalk((s) => ({ ...s, line, spoken: Math.floor((audio.currentTime / audio.duration) * text.length), wave: 'speaking' }))
          }, 80, true)
        }
        audio.onended = finish
        audio.onerror = finish
        audio.play().catch((error: unknown) => {
          // Una pausa a propósito (al salir de la vista) también corta el play(): no es un error.
          if (audioRef.current !== audio || !playingRef.current) return
          if (!(error instanceof DOMException && error.name === 'NotAllowedError')) return finish()
          playingRef.current = false
          // Si ni siquiera empezó, la conversación vuelve a seguir al scroll mientras tanto.
          if (stepRef.current === 'greeting' && audio.currentTime === 0) {
            stepRef.current = 'idle'
            audioRef.current = null
          }
          blocked()
        })
      }

      const advance = () => {
        if (!playingRef.current) return
        switch (stepRef.current) {
          case 'greeting':
            return say('greeting', greeting, 'heard')
          case 'heard':
            setTalk((s) => ({ ...s, wave: 'listening' }))
            return later(() => {
              heardRef.current = Math.min(heard.length, heardRef.current + 1)
              setTalk((s) => ({ ...s, heard: heardRef.current }))
              if (heardRef.current < heard.length) return
              clearTimers()
              stepRef.current = 'think'
              advance()
            }, HEARD_WORD_MS, true)
          case 'think':
            setTalk((s) => ({ ...s, wave: 'thinking' }))
            return later(() => {
              stepRef.current = 'reply'
              setTalk((s) => ({ ...s, line: 'reply', spoken: -1 }))
              advance()
            }, THINK_MS)
          case 'reply':
            return say('reply', reply, 'done')
          default:
            playingRef.current = false
        }
      }
      advance()
    },
    [locale, greeting, reply, heard.length, clearTimers, later],
  )

  // Clipper habla solo al llegar a esta parte (una vez por visita). Si se sale de la vista antes de
  // que termine, se pausa y, al volver, retoma donde quedó. Si el navegador todavía no deja sonar
  // (nadie ha tocado la página), empieza al primer toque o tecla.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let visible = false
    let waiting: (() => void) | null = null
    const unwait = () => {
      if (!waiting) return
      window.removeEventListener('pointerdown', waiting)
      window.removeEventListener('keydown', waiting)
      waiting = null
    }
    const start = () => {
      if (!visible || document.hidden) return
      unwait()
      play(() => {
        // Sin permiso para sonar: se reintenta con el primer toque o tecla.
        waiting = () => {
          unwait()
          start()
        }
        window.addEventListener('pointerdown', waiting, { once: true })
        window.addEventListener('keydown', waiting, { once: true })
      })
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
        else pause()
      },
      { threshold: SPEAK_WHEN_VISIBLE },
    )
    observer.observe(root)
    // La voz es solo de esta parte de Clipper: se calla en cuanto se va a otra página (al tocar un
    // enlace, antes de que termine la transición) o al volver atrás; al cambiar de pestaña se pausa.
    const onLink = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href]')) pause()
    }
    const onVisibility = () => (document.hidden ? pause() : start())
    document.addEventListener('click', onLink, true)
    window.addEventListener('popstate', pause)
    window.addEventListener('pagehide', pause)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      unwait()
      document.removeEventListener('click', onLink, true)
      window.removeEventListener('popstate', pause)
      window.removeEventListener('pagehide', pause)
      document.removeEventListener('visibilitychange', onVisibility)
      reset()
    }
  }, [play, pause, reset])

  const text = talk.line === 'reply' ? reply : greeting
  return (
    // Arriba deja sitio a las ondas, que son más anchas y altas que el orbe: así no tapan la etiqueta
    <div ref={rootRef} className="relative mx-auto flex flex-col items-center justify-center pt-[clamp(4rem,2.5rem+5vw,6rem)]" style={{ minHeight: stageBoxHeight({ narrow, height }) }}>
      {/* De fondo, a los lados, Clipper en el teléfono (escritorio) */}
      {!narrow &&
        phones.map((screen, i) => (
          <div key={screen.src} className={`absolute top-[8%] w-[13%] opacity-40 ${i === 0 ? 'left-[3%] -rotate-6' : 'right-[3%] rotate-6'}`}>
            <ShowcaseFrame screen={screen} />
          </div>
        ))}

      {/* El orbe y sus ondas de voz */}
      <div className="relative grid w-full place-items-center">
        <VoiceWaves state={talk.wave} pulse={talk.spoken} className="absolute inset-x-0 top-1/2 h-[clamp(9rem,6rem+10vw,15rem)] -translate-y-1/2" />
        <ClipperOrb size={narrow ? 132 : 188} state={talk.wave === 'listening' ? 'listening' : talk.wave === 'thinking' ? 'thinking' : 'idle'} className="relative" />
      </div>

      {/* Lo que pide el cliente, cuando le toca */}
      <p aria-hidden={talk.heard === 0} className={`mt-8 min-h-[1.5em] max-w-[40ch] text-center font-mono text-xs uppercase tracking-[0.14em] text-paper/55 transition-opacity duration-300 ${talk.heard ? 'opacity-100' : 'opacity-0'}`}>
        «{heard.slice(0, Math.max(1, talk.heard)).join(' ')}»
      </p>

      {/* Lo que dice Clipper: cada palabra se enciende cuando la dice */}
      <p aria-live="polite" className="mt-4 max-w-[26ch] text-center text-[clamp(1.6rem,0.9rem+2.6vw,3.2rem)] font-light leading-[1.12] tracking-tight">
        {words(text).map(({ w, at }) => (
          <span key={`${talk.line}-${at}`} className="transition-opacity duration-200" style={at <= talk.spoken ? { backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' } : { opacity: 0.22 }}>
            {w}{' '}
          </span>
        ))}
      </p>

    </div>
  )
}
