import { useEffect, useRef } from "react";
import { Player, money, styles } from "../lib/scoring";
async function picture(src: string) {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}
// Draw the same high-resolution artwork for display and export.
async function paint(p: Player, style: string, position?: number) {
  const [avatar, mountain] = await Promise.all([
    picture(p.avatar),
    style === "Summit" ? picture("/summit.webp") : null,
    document.fonts.load("800 40px Inter"),
    document.fonts.load("40px Brush"),
    document.fonts.load("italic 40px News"),
  ]);
  const el = document.createElement("canvas");
  el.width = 1600;
  el.height = 880;
  const ctx = el.getContext("2d")!;
  ctx.scale(2, 2);
  const graph = style === "Graph",
    ticket = style === "Ticket",
    mono = style === "Mono";
  const ink = graph ? "#fff" : "#101113",
    soft = graph ? "#c9ccd3" : "#444",
    accent = ticket ? "#b52918" : ink;
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    weight = 500,
    color = ink,
    font = "Inter",
    max = 750,
  ) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px " + font;
    ctx.letterSpacing = font === "Inter" ? -size * 0.035 + "px" : "0px";
    ctx.fillText(value, x, y, max);
  }
  ctx.fillStyle = graph ? "#171a20" : ticket ? "#fff8eb" : "white";
  ctx.fillRect(0, 0, 800, 440);
  if (!mono && !ticket) {
    ctx.fillStyle = graph ? "#ffffff0c" : "#1523330a";
    for (let i = 0; i < 800; i += 20) {
      ctx.fillRect(i, 0, 1, 440);
      ctx.fillRect(0, i, 800, 1);
    }
  }
  if (mountain) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.83;
    ctx.drawImage(mountain, 382, 78, 470, 313);
    ctx.restore();
  }
  if (graph && p.history.length > 1) {
    ctx.beginPath();
    const high = Math.max(...p.history),
      low = Math.min(...p.history);
    p.history.forEach((v, i) =>
      ctx.lineTo(
        328 + (470 * i) / (p.history.length - 1),
        365 - (220 * (v - low)) / Math.max(1, high - low),
      ),
    );
    ctx.strokeStyle = "#86bbff";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.lineTo(810, 430);
    ctx.lineTo(328, 430);
    const g = ctx.createLinearGradient(0, 110, 0, 430);
    g.addColorStop(0, "#78bdff70");
    g.addColorStop(1, "#78bdff00");
    ctx.fillStyle = g;
    ctx.fill();
  }
  if (graph && p.history.length < 2)
    text("No rating trend yet", 506, 364, 17, 500, soft);
  if (!avatar) {
    text(p.handle[0].toUpperCase(), 50, 97, 58, 800, ink);
  }
  if (avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(75, 78, 48, 0, 2 * Math.PI);
    ctx.clip();
    if (mono) ctx.filter = "grayscale(1)";
    ctx.drawImage(avatar, 27, 30, 96, 96);
    ctx.restore();
  }
  text(p.handle, 143, 77, 38, 800, graph || mono ? ink : p.color, "Inter", 410);
  text(p.rank, 144, 109, 22, 500, soft);
  text("CFWorth", 625, 56, 30, 850);
  if (position) text("Rank #" + position, 625, 83, 20, 650, soft, "Inter", 145);
  if (style === styles[0]) {
    text("My", 34, 223, 40, 500, ink, "Georgia");
    text("Codeforces", 109, 222, 59, 400, ink, "Brush", 261);
    text("worth", 384, 223, 40, 500, ink, "Georgia");
  } else text("CODEFORCES WORTH", 33, 207, 22, 700, accent, "monospace");
  text(money(p.worth), 27, 333, 123, 850, ink, "Inter", ticket ? 492 : 510);
  if (ticket) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 351);
    ctx.quadraticCurveTo(200, 340, 504, 352);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = "#9d9688";
    ctx.beginPath();
    ctx.moveTo(558, 0);
    ctx.lineTo(558, 440);
    ctx.stroke();
    for (let i = 0; i < 181; i += 5)
      ctx.fillRect(587 + i, 356, (i % 4) + 1, 34);
  } else if (mono) {
    ctx.fillRect(35, 145, 730, 2);
    ctx.fillRect(35, 358, 730, 2);
  }
  [
    ["Rating", p.rating],
    ["Peak", p.peak],
    ["Contests", p.contests],
  ].forEach(([key, val], i) => {
    if (ticket) {
      text(String(key), 590, 114 + i * 84, 20, 600, accent);
      text(String(val), 590, 155 + i * 84, 38, 800);
    } else {
      const x = 34 + 188 * i;
      text(String(key), x, 398, 22);
      text(String(val), x + [77, 59, 101][i], 398, 24, 800);
    }
  });
  text("FOR FUN", 708, 417, 15, 700, soft, "monospace");
  return el;
}
// A click can arrive while the avatar or the Summit background is loading.
const artwork = new WeakMap<HTMLCanvasElement, Promise<HTMLCanvasElement>>();

export function Card({
  player,
  style,
  position,
}: {
  player: Player;
  style: string;
  position?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const pending = paint(player, style, position);
    artwork.set(canvas, pending);
    pending
      .then((image) => {
        if (artwork.get(canvas) === pending)
          canvas.getContext("2d")!.drawImage(image, 0, 0);
      })
      .catch(() => artwork.get(canvas) === pending && artwork.delete(canvas));
    return () => {
      artwork.delete(canvas);
    };
  }, [player, style, position]);
  return (
    <canvas
      ref={ref}
      width={1600}
      height={880}
      role="img"
      aria-label={[
        player.handle,
        player.rank,
        money(player.worth),
        "Rating " + player.rating,
        "Peak " + player.peak,
        "Contests " + player.contests,
        ...(position ? ["CFWorth rank " + position] : []),
        "For fun",
      ].join(", ")}
    />
  );
}
export async function exportCards(root: HTMLElement) {
  const canvases = Array.from(root.querySelectorAll("canvas"));
  if (!canvases.length) throw Error("No cards to export");
  const cards = await Promise.all(
    canvases.map((canvas) => {
      const pending = artwork.get(canvas);
      if (!pending) throw Error("Card unavailable");
      return pending;
    }),
  );
  const result = document.createElement("canvas");
  result.width = 1600;
  result.height = cards.length === 1 ? 880 : 1784;
  const ctx = result.getContext("2d")!;
  ctx.fillStyle = "#ddd";
  ctx.fillRect(0, 0, result.width, result.height);
  cards.forEach((c, i) => ctx.drawImage(c, 0, 904 * i));
  return new Promise<Blob>((resolve, reject) =>
    result.toBlob((b) =>
      b ? resolve(b) : reject(Error("Image export unavailable")),
    ),
  );
}
