import type { ShowcaseVariant } from '@/lib/content/showcases'
import type { StageProps } from './shared'
import { FloatStage } from './float-stage'
import { FanStage } from './fan-stage'
import { LayersStage } from './layers-stage'
import { WipeStage } from './wipe-stage'
import { CalendarStage } from './calendar-stage'
import { LineupStage } from './lineup-stage'
import { VoiceStage } from './voice-stage'

/** Cada producto se muestra con su propio diseño (ver lib/content/showcases.ts) */
export const SHOWCASE_STAGES: Record<ShowcaseVariant, (props: StageProps) => React.JSX.Element> = {
  float: FloatStage,
  fan: FanStage,
  layers: LayersStage,
  wipe: WipeStage,
  calendar: CalendarStage,
  lineup: LineupStage,
  voice: VoiceStage,
}
