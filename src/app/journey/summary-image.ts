import { Shape, toPath } from './face-shapes';
import { Conclusion } from './journey';

const WIDTH = 1080;
const MIN_HEIGHT = 1350;
const MARGIN = 110;
const FACE = 270;
const DISPLAY = "'Plus Jakarta Sans', system-ui, sans-serif";
const TEXT = "'Instrument Sans', system-ui, sans-serif";

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    const longer = last ? `${last} ${word}` : word;
    if (!last || context.measureText(longer).width <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  // A single word wider than the line goes on below.
  return lines.flatMap((line) => {
    const parts: string[] = [];
    let part = '';
    for (const character of line) {
      if (part && context.measureText(part + character).width > width) {
        parts.push(part);
        part = '';
      }
      part += character;
    }
    return [...parts, part];
  });
}

/** The same number of lines, as even as they can be. */
function balance(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  let lines = wrap(context, text, width);
  for (let narrow = width - 20; narrow > width / 2; narrow -= 20) {
    const even = wrap(context, text, narrow);
    if (even.length > lines.length) break;
    lines = even;
  }
  return lines;
}

/**
 * The conclusion as a picture to keep: drawn here, in the browser, with the theme on screen. The
 * height grows when there is a lot to say.
 */
export function summaryImage(conclusion: Conclusion, face: Shape | null): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return Promise.resolve(null);
  const style = getComputedStyle(document.documentElement);
  const color = (name: string) => `rgb(${style.getPropertyValue(`--color-${name}`).trim()})`;
  const ink = color('on-surface');
  const muted = color('muted');
  const paper = color('background');

  /** Goes through the text from `y` down, drawing it or only measuring it. */
  const write = (y: number, draw: boolean): number => {
    const lines = (text: string, x: number, width: number, step: number, even = false) => {
      for (const line of (even ? balance : wrap)(context, text, width)) {
        if (draw) context.fillText(line, x, y);
        y += step;
      }
    };
    context.textAlign = 'center';
    context.fillStyle = ink;
    context.font = `600 60px ${DISPLAY}`;
    lines(conclusion.title, WIDTH / 2, 860, 72, true);
    y += 4;
    context.fillStyle = muted;
    context.font = `400 36px ${TEXT}`;
    lines(conclusion.close, WIDTH / 2, 760, 50, true);
    y += 52;
    context.textAlign = 'left';
    context.font = `400 34px ${TEXT}`;
    const column =
      MARGIN + 44 + Math.max(...conclusion.rows.map((r) => context.measureText(r.label).width));
    for (const row of conclusion.rows) {
      context.fillStyle = muted;
      context.font = `400 34px ${TEXT}`;
      if (draw) context.fillText(row.label, MARGIN, y);
      context.fillStyle = ink;
      context.font = `500 34px ${TEXT}`;
      lines(row.text, column, WIDTH - MARGIN - column, 46);
      y += 20;
    }
    return y;
  };

  const height = Math.max(MIN_HEIGHT, write(0, false) + 700);
  canvas.width = WIDTH;
  canvas.height = height;
  context.fillStyle = paper;
  context.fillRect(0, 0, WIDTH, height);
  const top = (height - MIN_HEIGHT) / 8 + 110;
  if (face) drawFace(context, face, (WIDTH - FACE) / 2, top, ink, paper);
  write(top + FACE + 110, true);
  context.textAlign = 'center';
  context.fillStyle = ink;
  context.font = `700 40px ${DISPLAY}`;
  context.fillText('lore.', WIDTH / 2, height - 70);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

function drawFace(
  context: CanvasRenderingContext2D,
  face: Shape,
  x: number,
  y: number,
  ink: string,
  paper: string,
): void {
  context.save();
  context.translate(x, y);
  context.scale(FACE / 96, FACE / 96);
  context.lineJoin = context.lineCap = 'round';
  context.fillStyle = context.strokeStyle = ink;
  if (face.ghosts > 0) {
    context.globalAlpha = face.ghosts * 0.25;
    context.fill(new Path2D('M66 40a28 28 0 1 1-56 0a28 28 0 1 1 56 0Z'));
    context.fill(new Path2D('M84 38a26 26 0 1 1-52 0a26 26 0 1 1 52 0Z'));
    context.globalAlpha = 1;
  }
  const body = new Path2D(toPath(face.body, true));
  context.fill(body);
  if (face.outline) {
    context.lineWidth = face.outline;
    context.stroke(body);
  }
  context.strokeStyle = paper;
  for (const [points, width] of [
    [face.left, face.eyes],
    [face.right, face.eyes],
    [face.mouth, face.lips],
  ] as const) {
    context.lineWidth = width;
    context.stroke(new Path2D(toPath(points)));
  }
  context.restore();
}

/** Downloads the picture on every device, phones included: no share sheet (Jose, 2026-12-31). */
export function savePicture(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName(name);
  document.body.append(link);
  link.click();
  link.remove();
  // Safari on iOS reads the file only after the person accepts the download: keep the URL alive meanwhile.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** name-YYYY-MM-DD-HHMMSS.png, local time: the phone never offers to replace an earlier picture. */
function fileName(name: string, date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `${name}-${day}-${time}.png`;
}
