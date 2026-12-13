export interface FilmState {
  clip: 'A' | 'B' | 'C';
  time: number;
  seamClip: 'A' | 'B' | null;
  seamTime: number;
  seamAlpha: number;
}

export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LandingTransform {
  active: boolean;
  land: number;
  cx: number;
  cy: number;
  scale: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  maskRx: number;
  maskRy: number;
}

export interface UiTimings {
  s1Opacity: number;
  s1ShiftY: number;
  s2TitleOpacity: number;
  s2TitleShiftY: number;
  labelOpacities: [number, number, number, number];
  labelLineScales: [number, number, number, number];
  arrowsOpacity: number;
  activeDash: 0 | 1;
  dashOpacity: number;
  plateOpacity: number;
  s3CopyOpacity: number;
  s3CopyShiftY: number;
  tagOpacities: [number, number, number, number, number, number];
  tagShiftYs: [number, number, number, number, number, number];
}

export function clamp(v: number, lo = 0, hi = 1): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function seg(v: number, a: number, b: number): number {
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  const inv = 1 - c;
  return 1 - inv * inv * inv;
}

export function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function getUnit(width: number, height: number): number {
  if (width <= 820) return 1;
  return Math.min(width / 1440, height / 810);
}

export function getScrollMultiplier(width: number): number {
  return width <= 820 ? 5.2 : 6;
}

export function getFilmState(
  s: number,
  introTime: number,
  introDone: boolean,
  reducedMotion: boolean,
): FilmState {
  const progress = clamp(s, 0, 1);
  if (progress <= 0) {
    const t = reducedMotion || introDone ? 4.24 : clamp(introTime, 0, 4.24);
    return { clip: 'A', time: t, seamClip: null, seamTime: 0, seamAlpha: 0 };
  }
  if (progress <= 0.3) {
    const t = (progress / 0.3) * 2.0;
    const seamAlpha = t < 0.5 ? 1 - smoothstep(t / 0.5) : 0;
    return {
      clip: 'B',
      time: t,
      seamClip: seamAlpha > 0 ? 'A' : null,
      seamTime: 4.24,
      seamAlpha,
    };
  }
  if (progress <= 0.4) {
    const u = (progress - 0.3) / 0.1;
    const t = 2.0 + easeOutCubic(u) * 2.2;
    return { clip: 'B', time: t, seamClip: null, seamTime: 0, seamAlpha: 0 };
  }
  if (progress <= 0.55) {
    return { clip: 'B', time: 4.2, seamClip: null, seamTime: 0, seamAlpha: 0 };
  }
  if (progress <= 0.75) {
    const u = (progress - 0.55) / 0.2;
    const t = u * 3.3;
    const seamAlpha = t < 0.5 ? 1 - smoothstep(t / 0.5) : 0;
    return {
      clip: 'C',
      time: t,
      seamClip: seamAlpha > 0 ? 'B' : null,
      seamTime: 4.2,
      seamAlpha,
    };
  }
  return { clip: 'C', time: 3.3, seamClip: null, seamTime: 0, seamAlpha: 0 };
}

export function getFrameRect(
  s: number,
  width: number,
  height: number,
): FrameRect {
  const k2 = easeInOutCubic(seg(s, 0.02, 0.14));
  if (width <= 820) {
    const fw = 2.2 * width;
    const fh = (fw * 9) / 16;
    const cx = lerp(0.5 * width, 0.385 * width, k2);
    const cy = lerp(0.5 * height, 0.53 * height, k2);
    return {
      x: cx - 0.485 * fw,
      y: cy - 0.5 * fh,
      w: fw,
      h: fh,
    };
  }
  const u = getUnit(width, height);
  const fw = lerp(1394, 1477, k2) * u;
  const fh = (fw * 9) / 16;
  const y = height / 2 + lerp(-431, -374, k2) * u;
  const x = width / 2 + lerp(4, -16, k2) * u - lerp(0.492, 0.48, k2) * fw;
  return { x, y, w: fw, h: fh };
}

export function getPlateRect(
  width: number,
  height: number,
  mobileCopyBottom = 260,
): FrameRect {
  if (width <= 820) {
    const pw = 1.04 * width;
    const ph = (pw * 9) / 16;
    const px = (width - pw) / 2;
    const topSpace = mobileCopyBottom + 24;
    const bottomSpace = height - 70;
    const py = (topSpace + bottomSpace) / 2 - ph / 2;
    return { x: px, y: py, w: pw, h: ph };
  }
  const u = getUnit(width, height);
  const pw = 1440 * u;
  const ph = 810 * u;
  return {
    x: (width - pw) / 2,
    y: height / 2 - 405 * u,
    w: pw,
    h: ph,
  };
}

export function getLandingTransform(
  s: number,
  frame: FrameRect,
  plate: FrameRect,
): LandingTransform {
  const land = easeInOutCubic(seg(s, 0.75, 0.85));
  const cx0 = frame.x + 0.493 * frame.w;
  const cy0 = frame.y + 0.53 * frame.h;
  const k = (0.151 * plate.w) / (0.346 * frame.w);
  const cx1 = plate.x + 0.4155 * plate.w;
  const cy1 = plate.y + 0.808 * plate.h - (0.833 - 0.53) * frame.h * k;

  const cx = lerp(cx0, cx1, land);
  const cy = lerp(cy0, cy1, land);
  const scale = lerp(1, k, land);
  const dw = frame.w * scale;
  const dh = frame.h * scale;
  const dx = cx - 0.493 * dw;
  const dy = cy - 0.53 * dh;
  const mask = clamp(land * 3, 0, 1);
  const rm = lerp(3, 1, mask);

  return {
    active: land > 0,
    land,
    cx,
    cy,
    scale,
    dx,
    dy,
    dw,
    dh,
    maskRx: 0.2 * dw * rm,
    maskRy: 0.36 * dh * rm,
  };
}

export function getUiTimings(
  s: number,
  width: number,
  height: number,
): UiTimings {
  const u = getUnit(width, height);
  const s1Opacity = 1 - smoothstep(seg(s, 0.02, 0.085));
  const s1ShiftY = -seg(s, 0, 0.1) * 60 * u;

  const s2In = smoothstep(seg(s, 0.06, 0.12));
  const s2Out = 1 - smoothstep(seg(s, 0.6, 0.72));
  const s2TitleOpacity = s2In * s2Out;
  const s2Rise = (1 - easeOutCubic(seg(s, 0.06, 0.13))) * 26 * u;
  const s2Exit = -easeInOutCubic(seg(s, 0.6, 0.72)) * 0.28 * height;
  const s2TitleShiftY = s2Rise + s2Exit;

  const labelOut = 1 - smoothstep(seg(s, 0.555, 0.585));
  const labelOpacities = [0, 1, 2, 3].map((i) => {
    const p = seg(s, 0.36 + 0.012 * i, 0.4 + 0.012 * i);
    return smoothstep(p) * labelOut;
  }) as [number, number, number, number];
  const labelLineScales = [0, 1, 2, 3].map((i) => {
    const p = seg(s, 0.36 + 0.012 * i, 0.4 + 0.012 * i);
    return lerp(0.2, 1, easeOutCubic(p));
  }) as [number, number, number, number];

  const arrowsOpacity =
    smoothstep(seg(s, 0.1, 0.14)) * (1 - smoothstep(seg(s, 0.58, 0.66)));
  const activeDash: 0 | 1 = s < 0.08 ? 0 : 1;
  const dashOpacity = 1 - smoothstep(seg(s, 0.68, 0.76));
  const plateOpacity = smoothstep(seg(s, 0.765, 0.845));

  const s3P = seg(s, 0.8, 0.88);
  const s3CopyOpacity = smoothstep(s3P);
  const s3CopyShiftY = (1 - easeOutCubic(s3P)) * 30 * u;

  const tagOpacities = [0, 1, 2, 3, 4, 5].map((i) => {
    const p = seg(s, 0.83 + 0.01 * i, 0.89 + 0.01 * i);
    return smoothstep(p);
  }) as [number, number, number, number, number, number];
  const tagShiftYs = [0, 1, 2, 3, 4, 5].map((i) => {
    const p = seg(s, 0.83 + 0.01 * i, 0.89 + 0.01 * i);
    return (1 - easeOutCubic(p)) * 10;
  }) as [number, number, number, number, number, number];

  return {
    s1Opacity,
    s1ShiftY,
    s2TitleOpacity,
    s2TitleShiftY,
    labelOpacities,
    labelLineScales,
    arrowsOpacity,
    activeDash,
    dashOpacity,
    plateOpacity,
    s3CopyOpacity,
    s3CopyShiftY,
    tagOpacities,
    tagShiftYs,
  };
}
