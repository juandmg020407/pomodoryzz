/**
 * URL pública del sitio.
 *
 * En Vercel, `VERCEL_PROJECT_PRODUCTION_URL` apunta siempre al dominio de
 * producción, incluso cuando el código se ejecuta en una preview, que es lo que
 * interesa para las URLs canónicas: una preview no debe declararse canónica ni
 * competir en los buscadores con la versión real.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit && explicit.length > 0) return stripTrailingSlash(explicit);

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel && vercel.length > 0) return `https://${stripTrailingSlash(vercel)}`;

  return "http://localhost:3000";
}

function stripTrailingSlash(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}
