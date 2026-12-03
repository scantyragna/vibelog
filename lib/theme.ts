import type { CSSProperties } from "react";

type ThemeCssProperties = CSSProperties & {
  "--moss": string;
  "--moss-dark": string;
  "--moss-soft": string;
  "--moss-foreground": string;
  "--clay": string;
  "--clay-soft": string;
  "--clay-foreground": string;
  "--serif": string;
  "--radius": string;
  "--radius-lg": string;
};

function normalizeHex(value: string, fallback: string): string {
  return /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
}

function shade(hex: string, factor: number): string {
  const channels = hex.slice(1).match(/.{2}/g)?.map((part) => parseInt(part, 16));
  if (!channels || channels.length !== 3) return hex;
  return `#${channels.map((channel) => Math.round(channel * factor).toString(16).padStart(2, "0")).join("")}`;
}

function tint(hex: string, amount: number): string {
  const channels = hex.slice(1).match(/.{2}/g)?.map((part) => parseInt(part, 16));
  if (!channels || channels.length !== 3) return hex;
  return `#${channels.map((channel) => Math.round(channel + (255 - channel) * amount).toString(16).padStart(2, "0")).join("")}`;
}

function foreground(hex: string): string {
  const channels = hex.slice(1).match(/.{2}/g)?.map((part) => parseInt(part, 16) / 255);
  if (!channels || channels.length !== 3) return "#ffffff";

  const luminance = channels
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    )
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);

  return (1.05 / (luminance + 0.05)) >= ((luminance + 0.05) / 0.05)
    ? "#ffffff"
    : "#212a23";
}

export function getStoreThemeStyle(
  primaryValue: string,
  accentValue: string,
  businessType = "other"
): ThemeCssProperties {
  const primary = normalizeHex(primaryValue, "#35543f");
  const accent = normalizeHex(accentValue, "#b06a48");
  const visualStyle =
    businessType === "food"
      ? {
          font: 'Georgia, "Times New Roman", serif',
          radius: "12px",
          largeRadius: "20px",
        }
      : businessType === "beauty"
        ? {
            font: '"Palatino Linotype", Palatino, Georgia, serif',
            radius: "22px",
            largeRadius: "32px",
          }
        : businessType === "services"
          ? {
              font: '"Inter", "Segoe UI", Arial, sans-serif',
              radius: "12px",
              largeRadius: "20px",
            }
          : {
              font: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
              radius: "18px",
              largeRadius: "28px",
            };

  return {
    "--moss": primary,
    "--moss-dark": shade(primary, 0.7),
    "--moss-soft": tint(primary, 0.88),
    "--moss-foreground": foreground(primary),
    "--clay": accent,
    "--clay-soft": tint(accent, 0.84),
    "--clay-foreground": foreground(accent),
    "--serif": visualStyle.font,
    "--radius": visualStyle.radius,
    "--radius-lg": visualStyle.largeRadius,
  };
}

type PaletteColor = {
  count: number;
  r: number;
  g: number;
  b: number;
};

function saturationAndHue(r: number, g: number, b: number): {
  saturation: number;
  hue: number;
  lightness: number;
} {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  const saturation =
    delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;

  if (delta !== 0) {
    if (max === red) hue = ((green - blue) / delta) % 6;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return { saturation, hue, lightness };
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

export async function extractLogoPalette(file: File): Promise<{
  primary: string;
  accent: string;
}> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const size = 72;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Image analysis is unavailable in this browser.");

    const scale = Math.min(size / bitmap.width, size / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    context.clearRect(0, 0, size, size);
    context.drawImage(
      bitmap,
      Math.round((size - width) / 2),
      Math.round((size - height) / 2),
      width,
      height
    );

    const { data } = context.getImageData(0, 0, size, size);
    const bins = new Map<string, PaletteColor>();
    const neutralBins = new Map<string, PaletteColor>();
    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] < 180) continue;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const { saturation, lightness } = saturationAndHue(r, g, b);
      const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
      if (saturation < 0.18) {
        if (lightness < 0.85) {
          const color = neutralBins.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
          color.count += 1;
          color.r += r;
          color.g += g;
          color.b += b;
          neutralBins.set(key, color);
        }
        continue;
      }
      if (lightness < 0.1 || lightness > 0.94) continue;

      const color = bins.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
      color.count += 1;
      color.r += r;
      color.g += g;
      color.b += b;
      bins.set(key, color);
    }

    const candidates = [...bins.values()]
      .map((color) => {
        const r = color.r / color.count;
        const g = color.g / color.count;
        const b = color.b / color.count;
        const { saturation, hue } = saturationAndHue(r, g, b);
        return {
          color: toHex(r, g, b),
          count: color.count,
          hue,
          score: color.count * (0.5 + saturation),
        };
      })
      .sort((a, b) => b.score - a.score);

    const first = candidates[0];
    if (!first) {
      const neutral = [...neutralBins.values()].sort((a, b) => b.count - a.count)[0];
      if (!neutral) return { primary: "#35543f", accent: "#b06a48" };
      const primary = toHex(
        neutral.r / neutral.count,
        neutral.g / neutral.count,
        neutral.b / neutral.count
      );
      return { primary, accent: toHex(...hueShift(primary, 38)) };
    }

    const second = candidates.find((candidate) => {
      const hueDistance = Math.abs(candidate.hue - first.hue);
      return Math.min(hueDistance, 360 - hueDistance) >= 28;
    });

    return {
      primary: first.color,
      accent: second?.color ?? toHex(...hueShift(first.color, 38)),
    };
  } finally {
    bitmap.close();
  }
}

function hueShift(hex: string, degrees: number): [number, number, number] {
  const channels = hex.slice(1).match(/.{2}/g)?.map((part) => parseInt(part, 16));
  if (!channels || channels.length !== 3) return [176, 106, 72];

  const [r, g, b] = channels.map((channel) => channel / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = saturationAndHue(r * 255, g * 255, b * 255).hue;
  hue = (hue + degrees) % 360;
  const lightness = Math.min(0.6, Math.max(0.34, (max + min) / 2));
  const saturation = delta === 0 ? 0.55 : delta / (1 - Math.abs(2 * lightness - 1));
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const segment = hue / 60;
  const secondary = chroma * (1 - Math.abs((segment % 2) - 1));
  const offset = lightness - chroma / 2;
  const rgb =
    segment < 1 ? [chroma, secondary, 0] :
    segment < 2 ? [secondary, chroma, 0] :
    segment < 3 ? [0, chroma, secondary] :
    segment < 4 ? [0, secondary, chroma] :
    segment < 5 ? [secondary, 0, chroma] :
    [chroma, 0, secondary];

  return rgb.map((channel) => Math.round((channel + offset) * 255)) as [
    number,
    number,
    number,
  ];
}
