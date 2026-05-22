/**
 * Centralized color constants for the app.
 * Uses { light, dark } objects for scheme-dependent colors.
 * Use resolveColor() to pick the right value based on color scheme.
 */

export interface SchemeColor {
  light: string;
  dark: string;
}

export type ColorValue = string | SchemeColor;

export function resolveColor(color: ColorValue, scheme: 'light' | 'dark'): string {
  return typeof color === 'string' ? color : color[scheme];
}

// Primary colors (iOS system colors)
export const primary = '#007AFF'; // systemBlue
export const secondary = '#8E8E93'; // systemGray
export const success = '#34C759'; // systemGreen
export const warning = '#FF9500'; // systemOrange

// Background colors
export const background: SchemeColor = { light: '#FFFFFF', dark: '#000000' };
export const secondaryBackground: SchemeColor = { light: '#F2F2F7', dark: '#2C2C2E' };

// Text colors
export const text: SchemeColor = { light: '#000000', dark: '#FFFFFF' };
export const secondaryText = '#8E8E93'; // same as systemGray

// Message bubble colors
export const userBubble: SchemeColor = { light: '#007AFF', dark: '#007AFF' };
export const aiBubble: SchemeColor = { light: '#E5E5EA', dark: '#3A3A3C' };
export const userBubbleText: SchemeColor = { light: '#FFFFFF', dark: '#FFFFFF' };
export const aiBubbleText: SchemeColor = { light: '#000000', dark: '#FFFFFF' };
