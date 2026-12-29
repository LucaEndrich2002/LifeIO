/**
 * The database functions refuse a request with an SQLSTATE of these classes.
 * Anything else (no connection, timeout, gateway page) says nothing about the
 * entry. The client returns such an error instead of throwing it.
 */
export function throwIfDisturbed(error: { code?: string } | null) {
  if (error && !/^(22|23|40|42)/.test(error.code ?? "")) throw error;
}
