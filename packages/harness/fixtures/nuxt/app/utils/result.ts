export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export function save(count: number): Result<number, Error> {
  return count > 0 ? { ok: true, value: count } : { ok: false, error: new Error('empty') };
}
