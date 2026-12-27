/**
 * Les comptes demandent le serveur de `server/`. Ils restent masqués tant que
 * la version n’est pas construite avec `VITE_ACCOUNTS=1` : aucun bouton, aucune
 * page `/stats` et aucun appel réseau.
 */
export const accountsEnabled = import.meta.env.VITE_ACCOUNTS === '1'
