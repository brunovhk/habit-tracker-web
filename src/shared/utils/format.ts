/** `1 day`, `2 days`. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}

/** `day in a row` for 1, `days in a row` otherwise (the number is shown elsewhere). */
export function daysInARow(count: number | null): string {
  return count === 1 ? 'day in a row' : 'days in a row';
}
