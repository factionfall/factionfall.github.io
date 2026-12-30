// What the versions bring that are out but not installed yet. Asked for only when somebody wants to know.

type Told = { readonly intro: string; readonly points: readonly string[] };
export type Change = {
  readonly version: string;
  readonly date: string;
  readonly texts: Readonly<Record<"en" | "de", Told>>;
};

const numbersOf = (version: string) => version.split(".").map(Number);

export function isNewer(one: string, than: string): boolean {
  const [a, b] = [numbersOf(one), numbersOf(than)];
  const at = a.findIndex((number, index) => number !== (b[index] ?? 0));
  return at >= 0 && (a[at] ?? 0) > (b[at] ?? 0);
}

const isTold = (value: unknown): value is Told => {
  const { intro, points } = (value ?? {}) as Partial<Told>;
  return typeof intro === "string" && Array.isArray(points) && points.every((one) => typeof one === "string");
};

/** From the file of the live version, newest first. What does not look as expected is left out: that version may know more than this one. */
export function changesSince(stored: unknown, installed: string): readonly Change[] {
  if (!Array.isArray(stored)) return [];
  return stored.filter((one: unknown): one is Change => {
    const { version, date, texts } = (one ?? {}) as Partial<Change>;
    return (
      typeof version === "string" &&
      typeof date === "string" &&
      isTold(texts?.en) &&
      isTold(texts?.de) &&
      isNewer(version, installed)
    );
  });
}

/** Null: it could not be loaded. */
export async function loadChanges(installed: string): Promise<readonly Change[] | null> {
  try {
    const response = await fetch("./changes.json", { cache: "no-store" });
    return response.ok ? changesSince(await response.json(), installed) : null;
  } catch {
    return null;
  }
}
