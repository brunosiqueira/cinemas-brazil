export const supportedLocales = ['pt-BR', 'en-US'] as const;

export type SupportedLocale = (typeof supportedLocales)[number];

export function resolveLocale(browserLocale: string | undefined): SupportedLocale {
  const normalized = browserLocale?.trim().replace(/_/g, '-').toLowerCase() ?? '';

  if (normalized === 'en' || normalized.startsWith('en-')) return 'en-US';
  if (normalized === 'pt' || normalized.startsWith('pt-')) return 'pt-BR';
  return 'pt-BR';
}
