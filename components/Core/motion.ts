/**
 * Shared motion tokens (Shifat 2026-12-29): one spring/ease/duration
 * source for every Core component — never re-declare values inline.
 * Durations derive from Theme.tsx Base Unit Time = 100ms:
 * Time.1x=100, 2x=200, 3x=300, 4x=400, Subtle.1=150, Subtle.2=250.
 */
export const shadeSpace = { '2XS': 2, XS: 4, S: 8, M: 12, L: 16, XL: 24, '2XL': 32, '3XL': 40, '5XL': 48, '9XL': 96, '14XL': 160 } as const;
export const shadeTime = { '1x': 100, '2x': 200, '3x': 300, '4x': 400, Subtle: { 1: 150, 2: 250 } } as const;
export const gentleSpring = { type: 'spring', stiffness: 260, damping: 26, mass: 0.9 } as const;
export const easeOutBack = [0.34, 1.56, 0.64, 1] as const;
export const easeInBack = [0.36, 0, 0.66, -0.56] as const;
export const easeOutBackSoft = [0.34, 1.25, 0.64, 1] as const;
export const easeInBackSoft = [0.36, 0, 0.66, -0.25] as const;
export const easeOut = [0.22, 1, 0.36, 1] as const;
export const easeIn = [0.4, 0, 1, 1] as const;
export const stateLayerGrowTransition = { duration: shadeTime['3x'] / 1000, ease: easeOut } as const;
export const stateLayerShrinkTransition = { duration: shadeTime['3x'] / 1000, ease: easeIn } as const;
export const accordionOpenTransition = { height: { duration: shadeTime['3x'] / 1000, ease: easeOutBackSoft } } as const;
export const accordionCloseTransition = { height: { duration: shadeTime.Subtle[2] / 1000, ease: easeInBackSoft } } as const;
export const stateLayerMoveTransition = stateLayerGrowTransition;
export const buttonSpring = { type: 'spring', stiffness: 400, damping: 30 } as const;
export const layoutTransition = gentleSpring;
