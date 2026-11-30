'use client'

/** Cifra de dos dígitos («03») */
const pad = (n: number) => String(n).padStart(2, '0')

interface ProcessStepsProps {
  labels: string[]
  active: number
  onSelect: (index: number) => void
  /** Nombre del grupo para lectores de pantalla */
  label: string
}

/**
 * Las seis etapas a la vista, bajo la fibra del proceso (pantallas anchas): una línea con un pin
 * por etapa que se llena hasta la actual. Tocar un pin lleva a esa etapa; así se puede volver a
 * cualquiera sin recorrerlas todas con el scroll.
 */
export function ProcessSteps({ labels, active, onSelect, label }: ProcessStepsProps) {
  const total = labels.length
  const last = total - 1
  // La línea va del centro del primer pin al centro del último (cada pin ocupa 1/total del ancho).
  const inset = `calc(100% / ${total * 2})`
  return (
    <nav aria-label={label} className="mt-[clamp(2.75rem,1rem+5svh,5rem)] w-full max-w-3xl">
      <ol className="relative flex">
        <span aria-hidden="true" className="absolute top-[7px] h-px bg-white/15" style={{ left: inset, right: inset }} />
        <span
          aria-hidden="true"
          className="absolute top-[7px] h-px origin-left bg-gradient-to-r from-[rgb(var(--signal))] via-[rgb(var(--ice))] to-[rgb(var(--spark))] shadow-[0_0_8px_rgb(var(--signal)/0.6)] transition-transform duration-500 ease-expo"
          style={{ left: inset, right: inset, transform: `scaleX(${last > 0 ? active / last : 0})` }}
        />
        {labels.map((name, i) => {
          const current = i === active
          const passed = i < active
          return (
            <li key={name} className="relative flex flex-1 justify-center">
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={current ? 'step' : undefined}
                className="group flex flex-col items-center gap-2.5 rounded-md px-1 pb-1 outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--signal))] focus-visible:ring-offset-4 focus-visible:ring-offset-[rgb(var(--void))]"
              >
                <span className="relative grid h-[15px] w-[15px] place-items-center" aria-hidden="true">
                  {/* El halo: fijo en la etapa actual; en las demás aparece al pasar el cursor */}
                  <span className={`absolute inset-[-7px] rounded-full bg-[rgb(var(--signal)/0.22)] transition-[opacity,transform] duration-300 ease-expo ${current ? 'opacity-100' : 'scale-50 opacity-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100'}`} />
                  <span
                    className={`relative rounded-full border transition-all duration-300 ease-expo ${
                      current
                        ? 'h-[15px] w-[15px] border-white bg-white shadow-[0_0_14px_3px_rgb(var(--signal)/0.75)]'
                        : passed
                          ? 'h-2.5 w-2.5 border-white/70 bg-[rgb(var(--signal))] group-hover:scale-150 group-hover:border-white group-hover:shadow-[0_0_12px_2px_rgb(var(--signal)/0.7)]'
                          : 'h-2.5 w-2.5 border-white/40 bg-[rgb(var(--void))] group-hover:scale-150 group-hover:border-white group-hover:bg-white/80 group-hover:shadow-[0_0_12px_2px_rgb(var(--signal)/0.7)]'
                    }`}
                  />
                </span>
                <span className="font-mono text-[10px] tabular-nums tracking-[0.14em] text-paper/40 transition-colors duration-300 group-hover:text-paper/80">{pad(i + 1)}</span>
                <span
                  className={`whitespace-nowrap text-xs transition-colors duration-300 ${current ? 'text-paper' : 'text-paper/50 group-hover:text-paper'}`}
                >
                  {name}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
