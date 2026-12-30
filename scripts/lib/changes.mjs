// What the title screen tells about versions that are not installed yet: dist/changes.json, out of the two changelogs.

const NUMBER = /^\d+\.\d+\.\d+$/;

// Sections "## 1.2.3 – 2026-01-31" with their introduction and their points, newest first as in the file
export function readChanges(markdown) {
  return markdown
    .split(/^## /m)
    .slice(1)
    .flatMap((section) => {
      const [heading = "", ...lines] = section.split("\n");
      const [version = "", date = ""] = heading.split(/\s+[–-]\s+/);
      if (!NUMBER.test(version.trim())) return [];
      const [intro = "", ...points] = lines.join("\n").split(/^- /m);
      const plain = (text) => text.trim().replace(/\s+/g, " ");
      return [{ version: version.trim(), date: date.trim(), intro: plain(intro), points: points.map(plain) }];
    });
}

// Only versions that are described in every language. By language: { en: markdown, de: markdown }
export function changesFile(changelogs) {
  const [first, ...others] = Object.entries(changelogs).map(([id, text]) => [id, readChanges(text)]);
  return first[1].flatMap(({ version, date, ...told }) => {
    const texts = { [first[0]]: told };
    for (const [id, all] of others) {
      const same = all.find((one) => one.version === version);
      if (!same) return [];
      texts[id] = { intro: same.intro, points: same.points };
    }
    return [{ version, date, texts }];
  });
}
