const NOISE =
  /\b(imm(?:euble)?|bloc|bureau|b[âa]timent|b[âa]t|app(?:artement)?|appt|[ée]tage|etg|r[ée]sidence|res|local|lot|tel|tél)\b\.?\s*[\w\-/]*/gi;

export function buildQueryVariants(raw: string): string[] {
  const clean = raw.replace(/\s+/g, " ").trim();
  const withoutNoise = clean
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .replace(/(,\s*)+/g, ", ")
    .replace(/^,\s*|,\s*$/g, "")
    .trim();

  const parts = withoutNoise
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const variants = [clean, withoutNoise];

  // Retire progressivement le début (n° de rue, nom d'immeuble...)
  for (let i = 1; i < parts.length - 1; i++) {
    variants.push(parts.slice(i).join(", "));
  }

  // Code postal + dernière partie (ville / gouvernorat)
  const postal = clean.match(/\b\d{4}\b/)?.[0];
  const lastPart = parts[parts.length - 1];
  if (postal && lastPart) variants.push(`${postal} ${lastPart}`);

  return [...new Set(variants.filter((v) => v.length > 2))].slice(0, 5);
}
