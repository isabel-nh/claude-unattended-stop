import { expect, mock, test } from 'claude-code/testing'

const ASK = {
  tool: 'AskUserQuestion' as const,
  tool_use_id: 'toolu_1',
  questions: [
    {
      question: 'Which option?',
      header: 'Option',
      multiSelect: false,
      options: [
        { label: 'A', description: 'First' },
        { label: 'B', description: 'Second' },
      ],
    },
  ],
}

test('an unanswered dialog is dismissed after five minutes', async ($, on) => {
  const clock = mock.clock(on)
  const statuses: (string | undefined)[] = []
  on('ui.status', (_, e) => (statuses.push(e.text), { value: undefined }))
  // The dialog beneath never answers.
  on('tool.call', () => new Promise(() => undefined))

  const call = $.tool.call(ASK)
  await clock.settle()
  expect(statuses.at(-1)).toBe('Question auto-dismisses in 5:00')

  await clock.advance(240_000)
  expect(statuses.at(-1)).toBe('Question auto-dismisses in 1:00')

  await clock.advance(60_000)
  const ran = await call
  expect(ran.deny).toBe('User failed to answer. The question dialog closed after 5:00 with no answer.')
  expect(statuses.at(-1)).toBe(undefined)
})

test('an answer in time passes through untouched', async ($, on) => {
  const clock = mock.clock(on)
  on('ui.status', () => ({ value: undefined }))
  on('tool.call', async () => {
    await clock.sleep(10_000)
    return { result: { questions: ASK.questions, answers: { 'Which option?': 'A' } } }
  })

  const call = $.tool.call(ASK)
  await clock.advance(10_000)
  const ran = await call
  expect(ran.deny).toBe(undefined)
  expect(ran.result).toEqual({ questions: ASK.questions, answers: { 'Which option?': 'A' } })
})

test('the configured limit replaces the default', { options: { timeoutSeconds: 45 } }, async ($, on) => {
  const clock = mock.clock(on)
  on('ui.status', () => ({ value: undefined }))
  on('tool.call', () => new Promise(() => undefined))

  const call = $.tool.call(ASK)
  await clock.advance(45_000)
  const ran = await call
  expect(ran.deny).toBe('User failed to answer. The question dialog closed after 0:45 with no answer.')
})
