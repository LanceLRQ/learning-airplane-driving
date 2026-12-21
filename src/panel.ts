import { assign, setup } from 'xstate'
export type Panel = { bat: boolean; alt: boolean; dim: number }
type Action = { type: 'BAT' } | { type: 'ALT' } | { type: 'DIM'; value: number }
export const light = (p: Panel) => p.bat ? p.dim : 0
export const panel = setup({
  types: { input: {} as 'preview' | undefined, context: {} as Panel, events: {} as Action }
}).createMachine({
  context: ({ input }) => ({ bat: input === 'preview', alt: false, dim: 0.7 }),
  on: {
    BAT: { actions: assign({ bat: ({ context }) => !context.bat }) },
    ALT: { actions: assign({ alt: ({ context }) => !context.alt }) },
    DIM: { actions: assign({ dim: ({ event }) => Math.max(0, Math.min(1, event.value)) }) }
  }
})
