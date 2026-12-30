// Pictures that the game draws itself for the graphics card. A phone may take them away while the page is in the background, and the
// memory of the card with them. three.js then sends everything to the card again, but from here it would get empty pictures: black
// ground. So each of them remembers how it was drawn.
import { CanvasTexture, SRGBColorSpace } from "three";

type Draw = (pen: CanvasRenderingContext2D) => void;

const drawings = new Map<CanvasTexture, () => HTMLCanvasElement>();

/** Also for canvases of others: in ordinary memory, not on the graphics card, as far as the browser listens. */
export const KEPT: CanvasRenderingContext2DSettings = { willReadFrequently: true };

/** A square picture. Whoever no longer needs it calls `dispose()`. */
export function drawingOf(size: number, draw: Draw): CanvasTexture {
  const paint = () => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const pen = canvas.getContext("2d", KEPT);
    if (pen) draw(pen);
    return canvas;
  };
  const texture = new CanvasTexture(paint());
  texture.colorSpace = SRGBColorSpace;
  drawings.set(texture, paint);
  texture.addEventListener("dispose", () => drawings.delete(texture));
  return texture;
}

/** Once the graphics card is back. On new canvases, because the old ones may still be lost. */
export function drawAgain(): void {
  for (const [texture, paint] of drawings) {
    texture.image = paint();
    texture.needsUpdate = true;
  }
}
