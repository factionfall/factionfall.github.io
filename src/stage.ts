// The small stage of the title screen: connects the figures of a story with the page. It comes after everything that one
// needs to begin, and without it nothing is missing.
import { loadModels, type Models } from "./models.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { loadStory, type ReadJson } from "./story/load.ts";
import type { StoryIndexEntry, StoryPack } from "./story/types.ts";
import { stageFrame } from "./ui/stageFrame.ts";
import type { Theatre } from "./view3d/Theatre.ts";

export function openStage(
  entries: readonly StoryIndexEntry[],
  read: ReadJson,
  {
    onShake,
    onModels,
  }: {
    readonly onShake: (strength: number) => void;
    /** Once the figures of a story are there. */
    readonly onModels: (story: StoryPack, models: Models) => void;
  },
): { readonly element: HTMLElement; readonly start: () => () => void } {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let plays = readSetting("stage") !== "0";
  const frame = stageFrame(plays, (next) => {
    plays = next;
    writeSetting("stage", next ? "1" : "0");
  });
  const { area } = frame;
  let theatre: Theatre | null = null;
  let left = false;

  const open = async () => {
    for (const entry of entries) {
      const story = await loadStory(read, entry);
      if (!story.look.models?.skits) continue;
      const models = await loadModels(story, entry.path);
      if (left) return;
      if (models) onModels(story, models);
      theatre = models?.theatre(area, { still, onShake }) ?? null;
      break;
    }
    if (theatre) run(theatre);
    else if (!left) frame.drop();
  };

  const ends: (() => void)[] = [];
  const run = (stage: Theatre) => {
    const resize = new ResizeObserver(() => stage.resize(area.clientWidth, area.clientHeight));
    resize.observe(area);
    let visible = true;
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    sight.observe(area);
    area.addEventListener("click", ({ clientX, clientY }) => {
      const { left: x, top: y } = area.getBoundingClientRect();
      if (plays) stage.tap({ x: clientX - x, y: clientY - y });
    });
    ends.push(
      () => resize.disconnect(),
      () => sight.disconnect(),
      () => stage.close(),
    );
    if (!plays) stage.showStill();
    frame.open(!still);
    if (still) return;
    let last = performance.now();
    let running = requestAnimationFrame(function draw(now) {
      running = requestAnimationFrame(draw);
      // After a time in the background it goes on where it was
      const passed = Math.min(50, Math.max(0, now - last));
      last = now;
      if (plays && visible) stage.update(passed);
    });
    ends.push(() => cancelAnimationFrame(running));
  };

  return {
    element: frame.element,
    start() {
      // First the page itself. Safari knows no idle moments
      const wait = setTimeout(() => {
        open().catch((error: unknown) => {
          console.warn(error);
          if (!left) frame.drop();
        });
      }, 60);
      return () => {
        left = true;
        clearTimeout(wait);
        for (const end of ends) end();
      };
    },
  };
}
