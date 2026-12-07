import type { EngineInterface, Register, Timer } from 'claude-code'

const DEFAULT_SECONDS = 300
const REASON = 'User failed to answer'

const limitMsOf = (value: unknown): number => {
  const seconds = Number(value)
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_SECONDS) * 1000
}

const formatRemaining = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

// Deadlines of the open dialogs, keyed by ask id. Several dialogs can wait at once.
type Deadlines = Map<string, number>

async function showStatus($: EngineInterface, deadlines: Deadlines): Promise<void> {
  if (deadlines.size === 0) {
    $.ui.status(undefined)
    return
  }
  const now = await $.clock.now()
  const soonest = Math.min(...deadlines.values())
  $.ui.status(`Question auto-dismisses in ${formatRemaining(soonest - now)}`)
}

export const register: Register = (on, options) => {
  const limitMs = limitMsOf(options.timeoutSeconds)
  const deadlines: Deadlines = new Map()
  let unnamed = 0

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    const id = e.tool_use_id ?? `ask-${++unnamed}`
    deadlines.set(id, (await $.clock.now()) + limitMs)

    const timers: Timer[] = []
    const expired = new Promise<typeof REASON>(resolve => {
      timers.push($.clock.after(limitMs, () => resolve(REASON)))
    })

    timers.push($.clock.every(1000, () => void showStatus($, deadlines)))
    await showStatus($, deadlines)

    try {
      // Returning while `next` is still pending makes the engine abort the dialog.
      const outcome = await Promise.race([next(e), expired])
      if (outcome !== REASON) return outcome
      return {
        deny: `${REASON}. The question dialog closed after ${formatRemaining(limitMs)} with no answer.`,
      }
    } finally {
      for (const timer of timers) timer.cancel()
      deadlines.delete(id)
      await showStatus($, deadlines)
    }
  })
}
