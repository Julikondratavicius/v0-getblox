export const easing = {
  out:    [0.16, 1, 0.3, 1],
  snap:   [0.34, 1.56, 0.64, 1],
  smooth: [0.4, 0, 0.2, 1],
  in:     [0.7, 0, 0.84, 0],
} as const

export type Easing = keyof typeof easing
