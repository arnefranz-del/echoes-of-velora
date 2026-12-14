import type { Graphics, Text } from '../core/types'
import { preset } from '../render/budget'

// One line of advice in the existing settings panel. Never query the GPU,
// open a dialog mid-jump, or change a player's fixed choice.
export function graphicsHint(quality: Graphics, touch: boolean, fps?: number): Text {
  if (fps !== undefined && fps < 20) {
    if (preset(quality, touch) === 'low')
      return [
        'Es ruckelt noch? Prüfe, ob dein Browser die Grafikbeschleunigung nutzt.',
        'Still choppy? Check whether your browser is using graphics acceleration.',
      ]
    if (quality === 'auto' || fps < 10)
      return [
        'Probier „Sparsam“. Dann muss dein Gerät weniger Schatten berechnen.',
        'Try Low for simpler shadows and smoother movement.',
      ]
    return [
      'Probier „Automatisch“. Dann passt sich die Auflösung beim Spielen an.',
      'Try Automatic to let the resolution adjust as you play.',
    ]
  }
  switch (quality) {
    case 'auto':
      return [
        'Wenn das Spiel ruckelt, passt sich die Auflösung an. Die Schrift bleibt scharf.',
        'If the game slows down, the resolution adjusts. Text stays sharp.',
      ]
    case 'high':
      return [
        'Feinere Schatten und Spiegelungen auf nassen Dächern. Für schnelle Grafikkarten.',
        'Finer shadows and reflections on wet rooftops. Best on faster graphics cards.',
      ]
    case 'medium':
      return ['Dynamische Schatten und Lichtschein.', 'Dynamic shadows and bloom.']
    case 'low':
      return [
        'Weniger Details und einfachere Schatten für schwächere Geräte.',
        'Fewer details and simpler shadows for slower devices.',
      ]
  }
}
