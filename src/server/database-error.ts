/**
 * The database functions refuse a request with an SQLSTATE of these classes.
 * Anything else (no connection, timeout, gateway page) says nothing about the
 * entry. The client returns such an error instead of throwing it.
 */
export function throwIfDisturbed(error: { code?: string } | null) {
  if (error && !/^(22|23|40|42)/.test(error.code ?? "")) throw error;
}

/** A new entry has no saved state to open, so its form offers no link to one. */
export const createError = (code: string) =>
  code === "40001"
    ? // An earlier attempt was saved, but its answer got lost.
      "Dieser Eintrag wurde bereits gespeichert, vielleicht mit anderen Angaben. Deine Eingaben bleiben hier erhalten. Öffne den gespeicherten Eintrag in der Übersicht, um ihn zu ändern."
    : "Der Eintrag konnte nicht gespeichert werden. Deine Eingaben bleiben erhalten. Bitte prüfe deine Angaben und versuche es erneut.";
