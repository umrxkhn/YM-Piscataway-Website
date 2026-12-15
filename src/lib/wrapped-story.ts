import ymLogo from "@/assets/ym-logo.png";
import type { PersonalWrapped } from "@/lib/wrapped";
import { showsStanding } from "@/lib/wrapped-scenes";

const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;

function cssColor(token: string) {
  const value = getComputedStyle(document.querySelector(".wrapped-root") ?? document.documentElement).getPropertyValue(token).trim();
  return `hsl(${value})`;
}

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines = 5) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((currentLine, index) => context.fillText(currentLine, x, y + index * lineHeight));
  return y + Math.min(lines.length, maxLines) * lineHeight;
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

export async function createPersonalStoryBlob(data: PersonalWrapped) {
  const canvas = document.createElement("canvas");
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not create the Story image");

  const background = cssColor("--wrapped-background");
  const foreground = cssColor("--wrapped-foreground");
  const gold = cssColor("--wrapped-gold");
  const cyan = cssColor("--wrapped-cyan");
  const muted = cssColor("--wrapped-muted");

  context.fillStyle = background;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  const glow = context.createRadialGradient(920, 200, 20, 920, 200, 720);
  glow.addColorStop(0, gold);
  glow.addColorStop(1, background);
  context.globalAlpha = 0.24;
  context.fillStyle = glow;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  context.globalAlpha = 1;

  context.strokeStyle = cyan;
  context.globalAlpha = 0.35;
  context.lineWidth = 4;
  context.beginPath();
  context.arc(-90, 1460, 460, 0, Math.PI * 2);
  context.stroke();
  context.globalAlpha = 1;

  try {
    const logo = await loadImage(ymLogo);
    context.save();
    context.beginPath();
    context.arc(540, 190, 90, 0, Math.PI * 2);
    context.clip();
    context.drawImage(logo, 450, 100, 180, 180);
    context.restore();
  } catch {
    context.fillStyle = gold;
    context.font = '700 64px "Computer Modern Serif", serif';
    context.textAlign = "center";
    context.fillText("YM", 540, 210);
  }

  context.textAlign = "center";
  context.fillStyle = foreground;
  context.font = '400 28px "Computer Modern Serif", serif';
  context.fillText("YOUNG MUSLIMS · PISCATAWAY", 540, 340);
  context.fillStyle = gold;
  context.font = '700 118px "Computer Modern Serif", serif';
  context.fillText("MY WRAPPED", 540, 485);
  context.fillStyle = foreground;
  context.font = '700 150px "Computer Modern Serif", serif';
  context.fillText(String(data.year ?? 2026), 540, 630);

  context.fillStyle = foreground;
  context.font = '700 54px "Computer Modern Serif", serif';
  context.fillText(data.display_name ?? "Brother", 540, 750);

  const milestoneCount = data.milestones?.length ?? 0;
  const stats = [
    { value: String(data.nn_attended ?? 0), label: "Neighborhood Nights" },
    data.attendance_percentage != null
      ? { value: `${data.attendance_percentage}%`, label: "Of nights attended" }
      : { value: String(data.total_hours ?? 0), label: "Hours of brotherhood" },
    { value: String(milestoneCount), label: milestoneCount === 1 ? "Milestone unlocked" : "Milestones unlocked" },
    showsStanding(data)
      ? { value: `Top ${data.attendance_percentile}%`, label: "Attendance" }
      : { value: String(data.roster_size ?? ""), label: "Brothers this year" },
  ];

  stats.forEach((stat, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = 90 + column * 460;
    const y = 850 + row * 280;
    context.fillStyle = "hsl(0 0% 100% / 0.06)";
    roundedRect(context, x, y, 440, 235, 32);
    context.fill();
    context.strokeStyle = gold;
    context.globalAlpha = 0.5;
    context.lineWidth = 2;
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = index % 2 ? cyan : gold;
    context.font = '700 72px "Computer Modern Serif", serif';
    context.fillText(stat.value, x + 220, y + 105);
    context.fillStyle = muted;
    context.font = '400 27px "Computer Modern Serif", serif';
    context.fillText(stat.label, x + 220, y + 165);
  });

  context.fillStyle = foreground;
  context.font = '700 48px "Computer Modern Serif", serif';
  context.fillText("YOUR YM PERSONALITY", 540, 1480);
  context.fillStyle = gold;
  context.font = '700 68px "Computer Modern Serif", serif';
  wrapText(context, data.personality ?? "Part of the brotherhood", 540, 1570, 900, 78, 2);

  context.fillStyle = muted;
  context.font = '400 28px "Computer Modern Serif", serif';
  const footer = data.brotherhood_twin ? `Brotherhood twin: ${data.brotherhood_twin}` : "Every Friday, every halaqah, every memory";
  context.fillText(footer, 540, 1780);
  context.fillStyle = foreground;
  context.font = '400 25px "Computer Modern Serif", serif';
  context.fillText("ympiscataway.com/wrapped", 540, 1840);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Your browser could not create the Story image")), "image/png", 1);
  });
}

export async function sharePersonalStory(data: PersonalWrapped, mode: "share" | "download") {
  const blob = await createPersonalStoryBlob(data);
  const file = new File([blob], `ym-piscataway-wrapped-${data.year ?? 2026}.png`, { type: "image/png" });

  if (mode === "share" && navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      files: [file],
      title: `My YM Piscataway Wrapped ${data.year ?? 2026}`,
      text: "Every Friday, every halaqah, every memory",
    });
    return "shared" as const;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return "downloaded" as const;
}
