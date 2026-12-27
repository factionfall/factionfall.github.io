// How long the game leaves people alone after they have answered a request.
const PAUSE = 90;

/** `answered`: the day as a setting keeps it, null = never. Days as in today.ts. */
export function asksAgain(answered: string | null, today: number): boolean {
  const day = Number(answered ?? Number.NaN);
  // A clock that was wrong must not silence it for years
  return !Number.isSafeInteger(day) || day > today || today - day >= PAUSE;
}
