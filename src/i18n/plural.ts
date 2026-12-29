type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Picks the right form for a number. Arabic has six of them. */
export function plural(locale: string, amount: number, forms: Forms): string {
  return forms[new Intl.PluralRules(locale).select(amount)] ?? forms.other;
}
