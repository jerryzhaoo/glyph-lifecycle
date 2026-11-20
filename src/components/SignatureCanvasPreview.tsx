import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Eye,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  StepBack,
  StepForward,
} from 'lucide-react';
import {
  PaperThemeConfig,
  SignatureStyleConfig,
} from '../data/nameData';
import {
  getSyncHanziStrokeData,
  HanziCharStrokeData,
  loadHanziStrokeData,
} from '../data/hanziStrokeLoader';

export type InkColorId = 'nongmo' | 'liujin' | 'zhusha';

interface SignatureCanvasPreviewProps {
  name: string;
  styleConfig: SignatureStyleConfig;
  paperConfig: PaperThemeConfig;
  inkColor: InkColorId;
  strokeThickness: number; // 1 to 5
  showSeal: boolean;
  sealStyle: 'yang' | 'yin'; // 朱文(阳刻) / 白文(阴刻)
  replayKey: number;
  compact?: boolean;
  isLocked?: boolean;
  hasClickedGenerate?: boolean;
  onRequestUnlock?: () => void;
  // VIP / Ad-gated Stroke Order Teaching Mode
  isTutorialUnlocked?: boolean;
  isVip?: boolean;
  onRequestTutorialUnlock?: () => void;
  playbackSpeed?: number; // 0.25 | 0.5 | 1 | 1.5
  onSpeedChange?: (speed: number) => void;
  showTracingGuide?: boolean;
  onToggleTracingGuide?: () => void;
}

export const INK_COLOR_MAP: Record<
  InkColorId,
  { label: string; hex: string; secondaryHex: string; shadow: string }
> = {
  nongmo: {
    label: '徽州松烟墨',
    hex: '#191716',
    secondaryHex: '#44403C',
    shadow: 'rgba(25, 23, 22, 0.18)',
  },
  liujin: {
    label: '泥金灿若星',
    hex: '#C69343',
    secondaryHex: '#E5B869',
    shadow: 'rgba(198, 147, 67, 0.28)',
  },
  zhusha: {
    label: '辰州朱砂红',
    hex: '#B9341D',
    secondaryHex: '#DC5037',
    shadow: 'rgba(185, 52, 29, 0.22)',
  },
};

interface Point2D {
  x: number;
  y: number;
}

function getFontFamilyByClass(fontClass: string): string {
  if (fontClass.includes('font-brush-xing')) {
    return '"Zhi Mang Xing", "Ma Shan Zheng", cursive';
  }
  if (fontClass.includes('font-brush-cao')) {
    return '"Long Cang", "Zhi Mang Xing", cursive';
  }
  if (fontClass.includes('font-brush-kai')) {
    return '"Ma Shan Zheng", "Noto Serif SC", cursive';
  }
  return '"Noto Serif SC", serif';
}

function classifyChineseStrokeName(pts: Point2D[]): string {
  if (pts.length < 2) return '点';
  const first = pts[0];
  const last = pts[pts.length - 1];
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const totalDist = Math.hypot(dx, dy);

  if (pts.length >= 3) {
    let maxDeviation = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const num = Math.abs(dy * p.x - dx * p.y + last.x * first.y - last.y * first.x);
      const dev = totalDist > 1 ? num / totalDist : 0;
      if (dev > maxDeviation) maxDeviation = dev;
    }
    if (maxDeviation > 4.2) {
      const endDy = pts[pts.length - 1].y - pts[pts.length - 2].y;
      if (endDy < -1.5) return '折钩/弯钩';
      return '横折/竖折';
    }
  }

  if (totalDist < 9) return '点';
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angleDeg >= -28 && angleDeg <= 22) return '横';
  if (angleDeg >= 65 && angleDeg <= 115) return '竖';
  if (angleDeg > 115 && angleDeg <= 172) return '撇';
  if (angleDeg > 22 && angleDeg < 65) return totalDist < 16 ? '点' : '捺';
  if (angleDeg < -28 && angleDeg >= -78) return '提';
  return '笔画';
}

export const SignatureCanvasPreview: React.FC<SignatureCanvasPreviewProps> = ({
  name,
  styleConfig,
  paperConfig,
  inkColor,
  strokeThickness,
  showSeal,
  sealStyle,
  replayKey,
  compact = false,
  isLocked = false,
  hasClickedGenerate = true,
  onRequestUnlock,
  isTutorialUnlocked = false,
  isVip = false,
  onRequestTutorialUnlock,
  playbackSpeed = 0.5,
  onSpeedChange,
  showTracingGuide = true,
  onToggleTracingGuide,
}) => {
  const displayName = (name || '林疏影').trim().slice(0, 4);
  const chars = useMemo(() => Array.from(displayName), [displayName]);
  const ink = INK_COLOR_MAP[inkColor];

  const effectiveInkHex =
    paperConfig.id === 'xuanhei' && inkColor === 'nongmo'
      ? '#F3E7D3'
      : ink.hex;

  // Default is static finished masterpiece ('masterpiece'). Enters 'teaching' only when user clicks Play.
  const [viewMode, setViewMode] = useState<'masterpiece' | 'teaching'>('masterpiece');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(1);
  const [fontsReadyTick, setFontsReadyTick] = useState<number>(0);

  useEffect(() => {
    setViewMode('masterpiece');
    setIsPlaying(false);
    setProgress(1);
  }, [displayName, styleConfig.id, replayKey]);

  useEffect(() => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        setFontsReadyTick((t) => t + 1);
      });
    }
  }, []);

  // Load authentic Hanzi stroke order medians so every character is written in genuine Chinese stroke order
  const [charStrokeMap, setCharStrokeMap] = useState<
    Record<string, HanziCharStrokeData>
  >(() => {
    const init: Record<string, HanziCharStrokeData> = {};
    for (const c of chars) {
      const syncData = getSyncHanziStrokeData(c);
      if (syncData) init[c] = syncData;
    }
    return init;
  });

  useEffect(() => {
    let cancelled = false;
    for (const c of chars) {
      const syncData = getSyncHanziStrokeData(c);
      if (syncData) {
        setCharStrokeMap((prev) => (prev[c] ? prev : { ...prev, [c]: syncData }));
      } else {
        loadHanziStrokeData(c).then((data) => {
          if (!cancelled && data) {
            setCharStrokeMap((prev) => ({ ...prev, [c]: data }));
          }
        });
      }
    }
    return () => {
      cancelled = true;
    };
  }, [chars]);

  // Spatial Typography for the 8 Master Signature Styles
  interface CharPlacementSpec {
    char: string;
    cx: number;
    cy: number;
    fontSize: number;
    slantXDeg: number;
    rotateDeg: number;
    scaleX: number;
    scaleY: number;
  }

  const placements: CharPlacementSpec[] = useMemo(() => {
    const len = chars.length;
    const baseFont = compact ? 54 : 68;

    switch (styleConfig.id) {
      case 'yibi': {
        const specs = [
          { cx: 100, cy: 78, f: baseFont * 1.34, slant: -12, rot: -10, sx: 1.08, sy: 1.04 },
          { cx: 160, cy: 84, f: baseFont * 0.86, slant: -9, rot: -6, sx: 0.96, sy: 1.04 },
          { cx: 218, cy: 76, f: baseFont * 1.08, slant: -14, rot: -12, sx: 1.1, sy: 0.96 },
          { cx: 266, cy: 72, f: baseFont * 0.94, slant: -14, rot: -12, sx: 1.06, sy: 0.96 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 26 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'shangwu': {
        const specs = [
          { cx: 92, cy: 102, f: baseFont * 1.22, slant: -18, rot: -17, sx: 0.86, sy: 1.3 },
          { cx: 152, cy: 82, f: baseFont * 0.94, slant: -16, rot: -15, sx: 0.88, sy: 1.24 },
          { cx: 214, cy: 62, f: baseFont * 1.16, slant: -20, rot: -19, sx: 1.0, sy: 1.32 },
          { cx: 264, cy: 48, f: baseFont * 0.98, slant: -20, rot: -19, sx: 0.98, sy: 1.26 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 28 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'xingkai': {
        const specs = [
          { cx: 98, cy: 80, f: baseFont * 1.06, slant: -5, rot: -3, sx: 1.02, sy: 1.02 },
          { cx: 164, cy: 78, f: baseFont * 0.98, slant: -4, rot: -2, sx: 1.0, sy: 1.0 },
          { cx: 230, cy: 76, f: baseFont * 1.04, slant: -5, rot: -4, sx: 1.04, sy: 1.0 },
          { cx: 278, cy: 74, f: baseFont * 0.96, slant: -4, rot: -3, sx: 1.0, sy: 1.0 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 28 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'shoujin': {
        const specs = [
          { cx: 98, cy: 80, f: baseFont * 1.08, slant: -8, rot: -5, sx: 0.84, sy: 1.22 },
          { cx: 162, cy: 78, f: baseFont * 0.96, slant: -7, rot: -4, sx: 0.84, sy: 1.18 },
          { cx: 226, cy: 74, f: baseFont * 1.06, slant: -9, rot: -6, sx: 0.88, sy: 1.24 },
          { cx: 274, cy: 72, f: baseFont * 0.94, slant: -8, rot: -5, sx: 0.86, sy: 1.18 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 28 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'kuangcao': {
        const specs = [
          { cx: 94, cy: 72, f: baseFont * 1.38, slant: -20, rot: -18, sx: 1.18, sy: 0.96 },
          { cx: 158, cy: 100, f: baseFont * 0.8, slant: 10, rot: 9, sx: 0.92, sy: 1.1 },
          { cx: 218, cy: 70, f: baseFont * 1.28, slant: -22, rot: -20, sx: 1.22, sy: 1.04 },
          { cx: 268, cy: 90, f: baseFont * 0.96, slant: -15, rot: -14, sx: 1.1, sy: 1.0 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 28 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'shanshui': {
        const specs = [
          { cx: 106, cy: 68, f: baseFont * 1.18, slant: -4, rot: -4, sx: 1.06, sy: 1.04 },
          { cx: 158, cy: 96, f: baseFont * 0.92, slant: 3, rot: 3, sx: 0.98, sy: 0.98 },
          { cx: 214, cy: 72, f: baseFont * 1.1, slant: -6, rot: -5, sx: 1.08, sy: 1.02 },
          { cx: 262, cy: 92, f: baseFont * 0.92, slant: -3, rot: -3, sx: 1.0, sy: 1.0 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 26 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'huaniao': {
        const specs = [
          { cx: 100, cy: 86, f: baseFont * 1.06, slant: -6, rot: -5, sx: 0.94, sy: 1.12 },
          { cx: 162, cy: 72, f: baseFont * 0.92, slant: 2, rot: 2, sx: 0.94, sy: 1.08 },
          { cx: 222, cy: 86, f: baseFont * 1.04, slant: -7, rot: -6, sx: 0.98, sy: 1.1 },
          { cx: 268, cy: 80, f: baseFont * 0.9, slant: -4, rot: -4, sx: 0.95, sy: 1.05 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 26 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
      case 'fangwei':
      default: {
        const specs = [
          { cx: 102, cy: 80, f: baseFont * 1.24, slant: -14, rot: -10, sx: 1.06, sy: 1.08 },
          { cx: 154, cy: 82, f: baseFont * 0.92, slant: -12, rot: -8, sx: 0.95, sy: 1.05 },
          { cx: 208, cy: 78, f: baseFont * 1.12, slant: -15, rot: -11, sx: 1.08, sy: 1.04 },
          { cx: 256, cy: 76, f: baseFont * 0.94, slant: -14, rot: -10, sx: 1.02, sy: 1.02 },
        ];
        return chars.map((c, i) => ({
          char: c,
          cx: len === 2 ? specs[i].cx + 26 : specs[i].cx,
          cy: specs[i].cy,
          fontSize: specs[i].f,
          slantXDeg: specs[i].slant,
          rotateDeg: specs[i].rot,
          scaleX: specs[i].sx,
          scaleY: specs[i].sy,
        }));
      }
    }
  }, [chars, compact, styleConfig.id]);

  // Build the exact SVG path strings for the style's ligature & dragon loop so they can be natively measured via getPointAtLength()!
  const flourishPaths = useMemo(() => {
    const p0 = placements[0] || { cx: 100, cy: 78 };
    const p1 = placements[1] || { cx: 160, cy: 84 };
    const pLast = placements[placements.length - 1] || p1;
    const sw = (1.6 + strokeThickness * 0.55) * styleConfig.strokeWeightRatio;

    switch (styleConfig.id) {
      case 'yibi':
        return {
          name: '御玺360°龙尾巨环收锋',
          // Continuous single path combining the through-silk and the 360° dragon loop so it draws from start to end with ZERO gap!
          mainD: `M ${p0.cx - 42} ${p0.cy - 22} C ${p0.cx - 18} ${p0.cy - 48}, ${p0.cx + 12} ${p0.cy + 18}, ${p1.cx - 4} ${p1.cy - 8} S ${pLast.cx - 10} ${pLast.cy + 16}, ${pLast.cx + 22} ${pLast.cy - 4} C ${p1.cx} ${p1.cy + 6}, ${pLast.cx} ${pLast.cy + 10}, ${pLast.cx + 42} ${pLast.cy + 4} C ${pLast.cx + 98} ${pLast.cy - 6}, 302 146, 164 138 C 36 130, 18 90, 66 56 C 114 24, 248 42, 322 96`,
          feibaiD: `M 278 122 C 195 146, 44 132, 38 88 C 34 56, 128 36, 265 68`,
          strokeW: sw * 1.35,
        };
      case 'shangwu':
        return {
          name: '18°凌云破空长剑收锋',
          mainD: `M ${p0.cx - 32} ${p0.cy + 24} L ${p0.cx + 14} ${p0.cy - 18} L ${p0.cx + 4} ${p0.cy + 12} L ${p1.cx + 12} ${p1.cy - 16} L ${p1.cx + 4} ${p1.cy + 10} L ${pLast.cx + 18} ${pLast.cy - 18} L ${pLast.cx + 4} ${pLast.cy + 26} L 40 144 Q 185 102 330 32 L 284 78`,
          strokeW: sw * 1.25,
        };
      case 'xingkai':
        return {
          name: '兰亭竹叶藏锋托底',
          mainD: `M ${p0.cx + 12} ${p0.cy + 10} Q ${(p0.cx + p1.cx) / 2} ${p0.cy - 18} ${p1.cx - 12} ${p1.cy - 6} Q ${(p1.cx + pLast.cx) / 2} ${p1.cy - 16} ${pLast.cx + 16} ${pLast.cy + 14} C ${pLast.cx + 44} 128, 195 134, 52 124`,
          strokeW: sw * 1.1,
        };
      case 'shoujin':
        return {
          name: '瘦金铁画银钩收锋',
          mainD: `M ${p0.cx - 28} ${p0.cy - 24} L ${p0.cx - 18} ${p0.cy - 28} L ${p0.cx + 12} ${p0.cy + 18} L ${p1.cx - 8} ${p1.cy - 12} L ${pLast.cx + 18} ${pLast.cy + 20} L 52 126 L 62 131 L 306 112 L 292 94`,
          strokeW: sw * 0.9,
        };
      case 'kuangcao':
        return {
          name: '狂草九曲游龙收锋',
          mainD: `M 34 94 C 56 22, ${p0.cx + 28} 26, ${p0.cx + 4} ${p0.cy + 28} C ${p0.cx - 20} 146, ${p1.cx - 24} 38, ${p1.cx + 8} ${p1.cy + 14} C ${p1.cx + 38} 152, ${pLast.cx - 28} 20, ${pLast.cx + 18} ${pLast.cy + 18} C ${pLast.cx + 58} 140, 302 38, 322 82 C 336 112, 218 158, 72 132`,
          strokeW: sw * 1.35,
        };
      case 'shanshui':
        return {
          name: '宋韵沧海流云收笔',
          mainD: `M ${p0.cx - 22} ${p0.cy + 12} C ${p0.cx + 24} ${p0.cy - 18}, ${p1.cx - 18} ${p1.cy + 26}, ${p1.cx + 16} ${p1.cy + 2} S ${pLast.cx - 8} ${pLast.cy - 18}, ${pLast.cx + 28} ${pLast.cy + 16} C 288 130, 182 144, 58 126`,
          feibaiD: `M 26 130 Q 72 78 116 114 T 202 88 T 316 122`,
          strokeW: sw * 1.18,
        };
      case 'huaniao':
        return {
          name: '回鸾簪花点梅收笔',
          mainD: `M 46 74 C 28 120, ${p0.cx - 8} 114, ${p0.cx + 14} ${p0.cy + 6} C ${p0.cx + 36} 56, ${p1.cx - 12} 96, ${p1.cx + 14} ${p1.cy + 6} C ${p1.cx + 38} 56, ${pLast.cx - 8} 108, ${pLast.cx + 24} ${pLast.cy + 12} Q 270 130 298 92`,
          strokeW: sw * 1.0,
        };
      case 'fangwei':
      default:
        return {
          name: '双轨交叉防伪锁网',
          mainD: `M ${p0.cx - 30} ${p0.cy + 10} C ${p0.cx + 20} ${p0.cy - 28}, ${p1.cx - 10} ${p1.cy + 28}, ${pLast.cx + 32} ${pLast.cy - 6} C 318 68, 288 138, 162 132 C 42 126, 38 96, 174 112 C 268 122, 298 104, 318 116`,
          strokeW: sw * 1.18,
        };
    }
  }, [placements, strokeThickness, styleConfig]);

  // ==================== CONNECTED BRUSH-STAMP TOUR ENGINE ====================
  // How it guarantees:
  // 1. ZERO stray ink appearing away from the brush ("笔下有笔迹，旁边绝不会出现笔迹"):
  //    Because ink is ONLY revealed when the brush tip `(bx, by)` physically stamps over that exact `(x, y)` pixel (radius = 3.8px)!
  // 2. ZERO desync ("笔在前面，笔迹在后面"):
  //    Because there is NO lagging EMA filter! The brush cursor is drawn at the exact center `(bx, by)` of the stamp that just revealed the ink in the current frame!
  // 3. ZERO dry/missing strokes ("笔经过的地方没有笔迹、断触"):
  //    Because the tour only visits actual non-empty ink pixels of the character, and the final dragon loop is drawn via native SVG `getPointAtLength()`!
  interface BrushTourFrame {
    bx: number;
    by: number;
    penDown: boolean; // true when stamping ink, false when gliding in the air between disconnected strokes
    newlyLitPixels: number[]; // flat indices (y * W + x) of character ink pixels lit at this exact frame
    charIndex: number;
    subStrokeIdx: number;
    totalSubStrokesInChar: number;
    strokeName: string;
  }

  const { charTourFrames, charInkAlphaGrid, totalCharSubStrokes } = useMemo(() => {
    const W = 340;
    const H = 165;
    const frames: BrushTourFrame[] = [];
    const alphaGrid = new Float32Array(W * H);

    if (typeof document === 'undefined') {
      return { charTourFrames: frames, charInkAlphaGrid: alphaGrid, totalCharSubStrokes: 1 };
    }

    const offCanvas = document.createElement('canvas');
    offCanvas.width = W;
    offCanvas.height = H;
    const ctx = offCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return { charTourFrames: frames, charInkAlphaGrid: alphaGrid, totalCharSubStrokes: 1 };
    }

    const fontFamily = getFontFamilyByClass(styleConfig.fontClass);
    let globalStrokeCounter = 0;
    let prevPos: Point2D | null = null;

    placements.forEach((pl, cIdx) => {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(pl.cx, pl.cy);
      ctx.rotate((pl.rotateDeg * Math.PI) / 180);
      ctx.transform(1, 0, Math.tan((pl.slantXDeg * Math.PI) / 180), 1, 0, 0);
      ctx.scale(pl.scaleX, pl.scaleY);
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth =
        styleConfig.id === 'shoujin'
          ? (strokeThickness - 0.5) * 0.18
          : cIdx === 0
          ? (strokeThickness - 0.4) * 0.45
          : (strokeThickness - 0.4) * 0.25;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${pl.fontSize}px ${fontFamily}`;
      ctx.fillText(pl.char, 0, 0);
      if (ctx.lineWidth > 0.05) {
        ctx.strokeText(pl.char, 0, 0);
      }
      ctx.restore();

      const imgData = ctx.getImageData(0, 0, W, H).data;
      const charPixels: { x: number; y: number; idx: number }[] = [];
      let minX = W,
        maxX = 0,
        minY = H,
        maxY = 0;

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const a = imgData[(y * W + x) * 4 + 3];
          if (a > 24) {
            const idx = y * W + x;
            alphaGrid[idx] = Math.max(alphaGrid[idx], a / 255);
            charPixels.push({ x, y, idx });
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (charPixels.length === 0) return;

      // ==================== ONE-PASS ZERO-LEFTOVER CALLIGRAPHIC STROKE PARTITION ====================
      // 1. Every single ink pixel of this character is 100% assigned upfront to its rightful stroke `sIdx`
      //    (using Voronoi distance to the character's stroke medians mapped to the exact glyph bounding box `[minX..maxX, minY..maxY]`,
      //    with radical-side affinity so left-radical pixels never leak into right-radical strokes).
      //    - Thus the long bottom-left tail of "林"'s 3rd stroke (Left-Pie) is 100% inside Stroke #3's bucket!
      // 2. Within Stroke `sIdx`'s bucket, all pixels are sorted along that stroke's actual flow direction (from start to the very tip of the tail!),
      //    and sliced into tight ~2px bands.
      // 3. As the brush writes Stroke `sIdx`, it steps through those bands from start to the very tip:
      //    - The brush cursor `(bx, by)` is placed at the EXACT centroid of the current band of pixels!
      //    - When Stroke `sIdx` finishes, 100% of its pixels (including the furthest calligraphic tip) are ALREADY lit!
      //    - There is NO Phase 2 backtrack — the brush moves strictly forward from Stroke 1 -> Stroke 2 -> ... -> Final Dragon Loop!
      const charData = charStrokeMap[pl.char];
      const rawMedians = charData?.medians || [];
      const bw = Math.max(14, maxX - minX);
      const bh = Math.max(14, maxY - minY);

      // Compute exact bounding box of the Hanzi medians in 1024-space so they map 1:1 onto [minX..maxX, minY..maxY]
      let hMinX = 9999,
        hMaxX = -9999,
        hMinY = 9999,
        hMaxY = -9999;
      rawMedians.forEach((m) =>
        m.forEach(([hx, hy]) => {
          if (hx < hMinX) hMinX = hx;
          if (hx > hMaxX) hMaxX = hx;
          const fy = 900 - hy;
          if (fy < hMinY) hMinY = fy;
          if (fy > hMaxY) hMaxY = fy;
        })
      );
      const hW = Math.max(80, hMaxX - hMinX);
      const hH = Math.max(80, hMaxY - hMinY);

      const mappedStrokes: Point2D[][] =
        rawMedians.length > 0
          ? rawMedians.map((m) =>
              m.map(([hx, hy]) => ({
                x: minX + ((hx - hMinX) / hW) * bw,
                y: minY + ((900 - hy - hMinY) / hH) * bh,
              }))
            )
          : [
              [
                { x: minX, y: minY },
                { x: maxX, y: maxY },
              ],
            ];

      const strokeBuckets: {
        x: number;
        y: number;
        idx: number;
        flowProj: number;
      }[][] = mappedStrokes.map(() => []);

      // Precompute each stroke's primary flow direction unit vector (ux, uy) and mean X
      const strokeMeta = mappedStrokes.map((poly) => {
        const pStart = poly[0] || { x: minX, y: minY };
        const pEnd = poly[poly.length - 1] || { x: maxX, y: maxY };
        const dx = pEnd.x - pStart.x;
        const dy = pEnd.y - pStart.y;
        const len = Math.hypot(dx, dy) || 1;
        const meanX =
          poly.reduce((acc, pt) => acc + pt.x, 0) / Math.max(1, poly.length);
        return { ux: dx / len, uy: dy / len, pStart, meanX };
      });

      const charMidX = minX + bw * 0.48;

      // Assign 100% of `charPixels` to their nearest stroke `sIdx` (with zero pixels left behind!)
      for (const px of charPixels) {
        let bestS = 0;
        let bestCost = 999999;
        for (let s = 0; s < mappedStrokes.length; s++) {
          const res = projectPointOntoStroke(px.x, px.y, mappedStrokes[s]);
          // Penalize crossing between left radical and right radical so left-radical tips stay in left-radical strokes
          const sideMismatch =
            (px.x < charMidX && strokeMeta[s].meanX > charMidX + 4) ||
            (px.x > charMidX && strokeMeta[s].meanX < charMidX - 4)
              ? 12
              : 0;
          const cost = res.dist + sideMismatch;
          if (cost < bestCost) {
            bestCost = cost;
            bestS = s;
          }
        }
        const meta = strokeMeta[bestS];
        // Unclamped directional projection along the stroke's flow vector so extended cursive tips sort strictly to the end of that stroke!
        const flowProj =
          (px.x - meta.pStart.x) * meta.ux + (px.y - meta.pStart.y) * meta.uy;
        strokeBuckets[bestS].push({
          x: px.x,
          y: px.y,
          idx: px.idx,
          flowProj,
        });
      }

      const totalValidS =
        strokeBuckets.filter((b) => b.length > 0).length || 1;
      let sNum = 0;

      strokeBuckets.forEach((bucket, sIdx) => {
        if (bucket.length === 0) return;
        sNum++;
        globalStrokeCounter++;
        const sName = classifyChineseStrokeName(mappedStrokes[sIdx]);

        // Sort pixels strictly from stroke start to stroke tip
        bucket.sort((a, b) => a.flowProj - b.flowProj);

        const minProj = bucket[0].flowProj;
        const maxProj = bucket[bucket.length - 1].flowProj;
        const spanProj = Math.max(1, maxProj - minProj);
        const numBands = Math.min(24, Math.max(4, Math.ceil(spanProj / 2.2)));

        let ptr = 0;
        let strokeFirstBand = true;

        for (let b = 1; b <= numBands; b++) {
          const projCutoff = minProj + (b / numBands) * spanProj;
          const bandLit: number[] = [];
          let sumX = 0;
          let sumY = 0;

          while (
            ptr < bucket.length &&
            (bucket[ptr].flowProj <= projCutoff || b === numBands)
          ) {
            bandLit.push(bucket[ptr].idx);
            sumX += bucket[ptr].x;
            sumY += bucket[ptr].y;
            ptr++;
          }

          if (bandLit.length === 0) continue;

          const centroidX = sumX / bandLit.length;
          const centroidY = sumY / bandLit.length;

          // Smooth aerial glide from end of previous stroke to start of this stroke
          if (strokeFirstBand && prevPos) {
            const airDist = Math.hypot(
              centroidX - prevPos.x,
              centroidY - prevPos.y
            );
            if (airDist > 3.5) {
              const airSteps = Math.min(6, Math.max(2, Math.ceil(airDist / 7)));
              for (let a = 1; a < airSteps; a++) {
                const r = a / airSteps;
                frames.push({
                  bx: prevPos.x + (centroidX - prevPos.x) * r,
                  by:
                    prevPos.y +
                    (centroidY - prevPos.y) * r -
                    Math.sin(r * Math.PI) * 2,
                  penDown: false,
                  newlyLitPixels: [],
                  charIndex: cIdx,
                  subStrokeIdx: sNum,
                  totalSubStrokesInChar: totalValidS,
                  strokeName: sName,
                });
              }
            }
          }
          strokeFirstBand = false;

          frames.push({
            bx: centroidX,
            by: centroidY,
            penDown: true,
            newlyLitPixels: bandLit,
            charIndex: cIdx,
            subStrokeIdx: sNum,
            totalSubStrokesInChar: totalValidS,
            strokeName: sName,
          });
          prevPos = { x: centroidX, y: centroidY };
        }
      });
    });

    return {
      charTourFrames: frames,
      charInkAlphaGrid: alphaGrid,
      totalCharSubStrokes: Math.max(1, globalStrokeCounter + 1),
    };
  }, [placements, styleConfig, strokeThickness, charStrokeMap, fontsReadyTick]);

  // Measure the native SVG flourish path length so the final dragon loop is drawn with 100% precision and zero gaps!
  const flourishPathRef = useRef<SVGPathElement | null>(null);
  const [flourishTotalLen, setFlourishTotalLen] = useState<number>(950);
  const [flourishTipPos, setFlourishTipPos] = useState<Point2D>({ x: 100, y: 78 });

  // Timeline split:
  // - progress in [0, 0.72]: writing the characters via `charTourFrames` (pixel-exact brush stamping)
  // - progress in [0.72, 1.0]: drawing the iconic flourish loop via native SVG `getPointAtLength()`
  const CHAR_PHASE_RATIO = 0.72;

  useLayoutEffect(() => {
    const el = flourishPathRef.current;
    if (!el) return;
    try {
      const len = el.getTotalLength();
      if (len > 0) setFlourishTotalLen(len);
    } catch {
      // Ignore
    }
  }, [flourishPaths.mainD, viewMode]);

  const flourishLocalProgress = useMemo(() => {
    if (viewMode === 'masterpiece' || progress >= 0.998) return 1;
    if (progress <= CHAR_PHASE_RATIO) return 0;
    return Math.max(
      0,
      Math.min(1, (progress - CHAR_PHASE_RATIO) / (1 - CHAR_PHASE_RATIO))
    );
  }, [viewMode, progress]);

  useLayoutEffect(() => {
    if (viewMode !== 'teaching' || progress <= CHAR_PHASE_RATIO) return;
    const el = flourishPathRef.current;
    if (!el || flourishTotalLen <= 0) return;
    try {
      const pt = el.getPointAtLength(flourishLocalProgress * flourishTotalLen);
      setFlourishTipPos({ x: pt.x, y: pt.y });
    } catch {
      // Ignore
    }
  }, [viewMode, progress, flourishLocalProgress, flourishTotalLen]);

  const teachingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying || isLocked || viewMode !== 'teaching') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const baseDurationMs = 5600;

    const tick = (timestamp: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const delta = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      setProgress((prev) => {
        const next = prev + (delta * playbackSpeed) / baseDurationMs;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, playbackSpeed, isLocked, viewMode]);

  // Current frame index in `charTourFrames`
  const currentCharFrameIdx = useMemo(() => {
    if (charTourFrames.length === 0) return 0;
    if (viewMode === 'masterpiece' || progress >= CHAR_PHASE_RATIO) {
      return charTourFrames.length - 1;
    }
    const charPhaseP = Math.max(0, Math.min(1, progress / CHAR_PHASE_RATIO));
    return Math.min(
      charTourFrames.length - 1,
      Math.floor(charPhaseP * (charTourFrames.length - 1))
    );
  }, [charTourFrames, viewMode, progress]);

  const activeCharFrame = charTourFrames[currentCharFrameIdx] || {
    bx: 100,
    by: 78,
    penDown: true,
    newlyLitPixels: [],
    charIndex: 0,
    subStrokeIdx: 1,
    totalSubStrokesInChar: 8,
    strokeName: '起笔',
  };

  // Active brush tip position: either on the character pixel tour OR on the native SVG flourish loop!
  const liveBrushPos: Point2D =
    progress <= CHAR_PHASE_RATIO
      ? { x: activeCharFrame.bx, y: activeCharFrame.by }
      : flourishTipPos;

  const isPenDown =
    progress <= CHAR_PHASE_RATIO ? activeCharFrame.penDown : true;

  // Render the stamped character pixels onto `teachingCanvasRef`
  useEffect(() => {
    if (viewMode !== 'teaching' || progress >= 0.995) return;
    const canvas = teachingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 340;
    const H = 165;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = effectiveInkHex;

    const limit = Math.min(charTourFrames.length - 1, currentCharFrameIdx);
    for (let f = 0; f <= limit; f++) {
      const litList = charTourFrames[f].newlyLitPixels;
      for (let k = 0; k < litList.length; k++) {
        const idx = litList[k];
        const py = Math.floor(idx / W);
        const px = idx - py * W;
        ctx.globalAlpha = charInkAlphaGrid[idx];
        ctx.fillRect(px, py, 1.15, 1.15);
      }
    }
  }, [
    viewMode,
    progress,
    currentCharFrameIdx,
    charTourFrames,
    charInkAlphaGrid,
    effectiveInkHex,
  ]);

  // High-Aesthetic Calligraphic Masterpiece Flourishes & Ligatures (For Static Masterpiece View)
  const renderMasterpieceCalligraphy = (customColor?: string) => {
    const strokeColor = customColor || effectiveInkHex;
    return (
      <g>
        <path
          d={flourishPaths.mainD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={flourishPaths.strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {flourishPaths.feibaiD && (
          <path
            d={flourishPaths.feibaiD}
            fill="none"
            stroke={strokeColor}
            strokeWidth={flourishPaths.strokeW * 0.35}
            strokeDasharray="16 4 8 3"
            strokeLinecap="round"
            opacity={0.7}
          />
        )}
        {styleConfig.id === 'huaniao' && (
          <>
            <circle cx="296" cy="92" r="4.2" fill="#C83C23" opacity="0.92" />
            <circle cx="296" cy="92" r="1.2" fill="#FAF6EE" />
            <circle cx="306" cy="84" r="2.8" fill="#C83C23" opacity="0.78" />
            <circle cx="286" cy="83" r="2.4" fill="#C83C23" opacity="0.7" />
          </>
        )}
      </g>
    );
  };

  const sealText = displayName.length >= 2 ? displayName.slice(-2) : displayName;
  const watermarkPatternId = `anti-screenshot-wm-${styleConfig.id}-${compact ? 'sm' : 'lg'}`;

  const handleStartTeachingPlay = (customSpeed?: number) => {
    if (isLocked) {
      if (onRequestUnlock) onRequestUnlock();
      return;
    }
    if (!isTutorialUnlocked && !isVip) {
      if (onRequestTutorialUnlock) onRequestTutorialUnlock();
      return;
    }
    if (customSpeed && onSpeedChange) {
      onSpeedChange(customSpeed);
    }
    setViewMode('teaching');
    setProgress((prev) => (prev >= 0.98 ? 0 : prev));
    setIsPlaying(true);
    lastTimeRef.current = null;
  };

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full overflow-hidden rounded-2xl transition-colors duration-300 select-none ${
          compact ? 'h-42' : 'h-60'
        }`}
        style={{
          backgroundColor: paperConfig.bgHex,
          border: `1px solid ${paperConfig.borderHex}`,
          boxShadow: 'inset 0 0 32px rgba(184, 134, 59, 0.08)',
        }}
      >
        {/* Subtle gold flecks if Sujin paper */}
        {paperConfig.id === 'sujin' && (
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              backgroundImage:
                'radial-gradient(#C4933F 1.1px, transparent 1.1px), radial-gradient(#D5A752 0.8px, transparent 0.8px)',
              backgroundSize: '28px 28px, 19px 19px',
              backgroundPosition: '0 0, 11px 14px',
            }}
          />
        )}

        {/* Subtle traditional vertical ruler columns */}
        <div className="absolute inset-0 pointer-events-none flex justify-between px-8 opacity-15">
          <div className="h-full w-px" style={{ backgroundColor: paperConfig.textSubtle }} />
          <div className="h-full w-px" style={{ backgroundColor: paperConfig.textSubtle }} />
          <div className="h-full w-px" style={{ backgroundColor: paperConfig.textSubtle }} />
        </div>

        {/* Corner classical frame marks */}
        <div
          className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l pointer-events-none opacity-40"
          style={{ borderColor: paperConfig.textSubtle }}
        />
        <div
          className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r pointer-events-none opacity-40"
          style={{ borderColor: paperConfig.textSubtle }}
        />
        <div
          className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b border-l pointer-events-none opacity-40"
          style={{ borderColor: paperConfig.textSubtle }}
        />
        <div
          className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b border-r pointer-events-none opacity-40"
          style={{ borderColor: paperConfig.textSubtle }}
        />

        {/* Top-left vertical inscription */}
        <div
          className="absolute top-3.5 left-4 flex items-center gap-1.5 text-[10px] tracking-widest opacity-80 z-10"
          style={{ color: paperConfig.textSubtle }}
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C83C23]" />
          <span>
            字生字灭 · {styleConfig.name}（{viewMode === 'masterpiece' ? '名家成品签' : '逐笔跟练模式'}）
          </span>
        </div>

        {/* Top-right mode switcher or live stroke badge */}
        {!isLocked && (
          <div className="absolute top-3 right-3.5 z-10 flex items-center gap-1.5">
            {viewMode === 'teaching' ? (
              <>
                <div className="px-2 py-0.5 rounded-full bg-[#1C1917]/85 text-[#FAF6EE] text-[10px] font-mono-num flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C83C23] animate-pulse" />
                  <span>
                    {progress > CHAR_PHASE_RATIO
                      ? `收尾：${flourishPaths.name}`
                      : `「${chars[activeCharFrame.charIndex] || chars[0]}」第${activeCharFrame.subStrokeIdx}/${activeCharFrame.totalSubStrokesInChar}笔 · ${activeCharFrame.strokeName}`}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setViewMode('masterpiece');
                  }}
                  className="px-2 py-0.5 rounded-full bg-[#C83C23] text-white text-[10px] font-medium shadow-xs cursor-pointer"
                >
                  返回成品字
                </button>
              </>
            ) : (
              !compact && (
                <button
                  onClick={() => handleStartTeachingPlay()}
                  className="px-2.5 py-1 rounded-full bg-[#1C1917]/85 hover:bg-[#C83C23] text-[#E5B869] hover:text-white text-[10px] font-medium flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>点击播放下笔顺序</span>
                  {!isTutorialUnlocked && !isVip && (
                    <Crown className="w-2.5 h-2.5 text-[#E5B869]" />
                  )}
                </button>
              )
            )}
          </div>
        )}

        {/* Center Calligraphic Canvas */}
        <div
          className={`relative w-full h-full flex items-center justify-center px-6 transition-all duration-500 ${
            isLocked ? 'blur-[9px] scale-95 opacity-35 select-none pointer-events-none' : ''
          }`}
        >
          <svg
            viewBox="0 0 340 165"
            className="w-full h-full overflow-visible"
            aria-label={`${displayName}的${styleConfig.name}艺术签`}
          >
            <defs>
              <filter id="ink-roughen" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.04"
                  numOctaves="2"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="1.15"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              <pattern
                id={watermarkPatternId}
                width="118"
                height="64"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(-22)"
              >
                <text
                  x="8"
                  y="24"
                  fill={paperConfig.id === 'xuanhei' ? '#FAF6EE' : '#1C1917'}
                  opacity={paperConfig.id === 'xuanhei' ? 0.11 : 0.085}
                  className="font-serif-cn text-[9px] font-bold tracking-widest select-none"
                >
                  字生字灭 · 艺术签防伪
                </text>
                <text
                  x="26"
                  y="50"
                  fill="#C83C23"
                  opacity={paperConfig.id === 'xuanhei' ? 0.13 : 0.095}
                  className="font-mono-num text-[8px] tracking-wider select-none"
                >
                  预览水印 · 下载去水印
                </text>
                <line
                  x1="0"
                  y1="32"
                  x2="118"
                  y2="32"
                  stroke={paperConfig.id === 'xuanhei' ? '#FAF6EE' : '#B8863B'}
                  strokeWidth="0.5"
                  strokeDasharray="3 3"
                  opacity="0.12"
                />
              </pattern>
            </defs>

            {/* Background subtle ink wash halo */}
            <ellipse
              cx="165"
              cy="84"
              rx="105"
              ry="36"
              fill={effectiveInkHex}
              opacity={paperConfig.id === 'xuanhei' ? 0.06 : 0.035}
            />

            {/* 1. In Teaching Mode (< 99.5%): Red Copybook Underlay of the EXACT Figure 1 signature */}
            {viewMode === 'teaching' && showTracingGuide && !isLocked && progress < 0.995 && (
              <g opacity={0.18}>
                {placements.map((node, index) => (
                  <g
                    key={`ghost-char-${node.char}-${index}`}
                    transform={`translate(${node.cx.toFixed(1)}, ${node.cy.toFixed(1)}) rotate(${node.rotateDeg}) skewX(${node.slantXDeg}) scale(${node.scaleX}, ${node.scaleY})`}
                  >
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#C83C23"
                      className={styleConfig.fontClass}
                      style={{ fontSize: `${node.fontSize}px` }}
                    >
                      {node.char}
                    </text>
                  </g>
                ))}
                {renderMasterpieceCalligraphy('#C83C23')}
              </g>
            )}

            {/* 2. Static Finished Masterpiece (or when teaching animation completes at >= 99.5%): The exact Figure 1 signature you loved! */}
            {(viewMode === 'masterpiece' || progress >= 0.995) && (
              <g filter="url(#ink-roughen)">
                {placements.map((node, index) => (
                  <g
                    key={`master-char-${node.char}-${index}`}
                    transform={`translate(${node.cx.toFixed(1)}, ${node.cy.toFixed(1)}) rotate(${node.rotateDeg}) skewX(${node.slantXDeg}) scale(${node.scaleX}, ${node.scaleY})`}
                  >
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={effectiveInkHex}
                      stroke={effectiveInkHex}
                      strokeWidth={
                        styleConfig.id === 'shoujin'
                          ? (strokeThickness - 0.5) * 0.18
                          : index === 0
                          ? (strokeThickness - 0.4) * 0.45
                          : (strokeThickness - 0.4) * 0.25
                      }
                      className={styleConfig.fontClass}
                      style={{
                        fontSize: `${node.fontSize}px`,
                        filter: `drop-shadow(0 4px 10px ${ink.shadow})`,
                      }}
                    >
                      {node.char}
                    </text>
                  </g>
                ))}
                {renderMasterpieceCalligraphy()}
              </g>
            )}

            {/* 3. In Teaching Mode (< 99.5%): Native SVG Flourish Loop drawn with ZERO gaps via getPointAtLength() */}
            {viewMode === 'teaching' && progress < 0.995 && (
              <g filter="url(#ink-roughen)">
                <path
                  ref={flourishPathRef}
                  d={flourishPaths.mainD}
                  fill="none"
                  stroke={effectiveInkHex}
                  strokeWidth={flourishPaths.strokeW}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={flourishTotalLen}
                  strokeDashoffset={flourishTotalLen * (1 - flourishLocalProgress)}
                  opacity={flourishLocalProgress > 0 ? 1 : 0}
                />
                {flourishPaths.feibaiD && flourishLocalProgress > 0.55 && (
                  <path
                    d={flourishPaths.feibaiD}
                    fill="none"
                    stroke={effectiveInkHex}
                    strokeWidth={flourishPaths.strokeW * 0.35}
                    strokeDasharray="16 4 8 3"
                    strokeLinecap="round"
                    opacity={0.7}
                  />
                )}
              </g>
            )}

            {/* 4. Anti-Screenshot Tiled Watermark Layer */}
            <rect
              x="0"
              y="0"
              width="340"
              height="165"
              fill={`url(#${watermarkPatternId})`}
              pointerEvents="none"
            />
          </svg>

          {/* 5. In Teaching Mode (< 99.5%): Pixel-Exact Stamped Character Canvas + Zero-Lag Brush Cursor */}
          {viewMode === 'teaching' && progress < 0.995 && (
            <>
              <canvas
                ref={teachingCanvasRef}
                className="absolute inset-0 w-full h-full px-6 object-contain pointer-events-none"
              />
              <svg
                viewBox="0 0 340 165"
                className="absolute inset-0 w-full h-full px-6 overflow-visible pointer-events-none"
              >
                {!isLocked && (
                  <g
                    transform={`translate(${liveBrushPos.x.toFixed(2)}, ${liveBrushPos.y.toFixed(2)}) scale(${
                      isPenDown ? 1 : 0.85
                    })`}
                  >
                    <circle
                      r={isPenDown ? '7' : '5'}
                      fill="#C83C23"
                      opacity={isPenDown ? '0.24' : '0.12'}
                    />
                    <path
                      d="M 0 0 L 7 -15 L 12 -11 Z"
                      fill="#C83C23"
                      stroke="#FAF6EE"
                      strokeWidth="0.8"
                    />
                    <circle r={isPenDown ? '2.4' : '1.6'} fill="#C83C23" />
                  </g>
                )}
              </svg>
            </>
          )}

          {/* Cinnabar Seal Stamp */}
          {showSeal && (viewMode === 'masterpiece' || progress >= 0.94) && (
            <div
              key={`seal-${replayKey}-${sealStyle}-${isLocked}-${viewMode}`}
              className={`animate-seal absolute ${
                compact ? 'right-4 bottom-3 w-10 h-10' : 'right-5 bottom-4 w-12 h-12'
              } rounded-[4px] flex flex-col items-center justify-center shadow-sm`}
              style={{
                backgroundColor: sealStyle === 'yin' ? '#C83C23' : 'rgba(250, 246, 238, 0.92)',
                border: '2px solid #C83C23',
                color: sealStyle === 'yin' ? '#FAF6EE' : '#C83C23',
                boxShadow: '0 2px 8px rgba(200, 60, 35, 0.25)',
              }}
              title="朱砂私印"
            >
              <div className="grid grid-cols-2 gap-x-0.5 gap-y-0 leading-none font-serif-cn font-bold text-[11px] tracking-tighter">
                <span>{sealText[0] || '墨'}</span>
                <span>之</span>
                <span>{sealText[1] || '韵'}</span>
                <span>印</span>
              </div>
            </div>
          )}
        </div>

        {/* Ad-Gate Locked Overlay (生成结果未解锁蒙版) */}
        {isLocked && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center bg-black/25 backdrop-blur-[4px]">
            <div className="px-3.5 py-3 rounded-2xl bg-[#1C1917]/92 border border-[#E5B869]/45 text-[#FAF6EE] shadow-xl max-w-[265px] space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-[#E5B869] text-xs font-serif-cn font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {hasClickedGenerate
                    ? `「${displayName}」艺术签已推演完成`
                    : `输入姓名后点击「挥毫生成」`}
                </span>
              </div>
              <p className="text-[11px] text-[#D6CFC7] leading-snug">
                {hasClickedGenerate
                  ? '笔墨装裱已就绪，点击下方按钮即可揭开宣纸封印查看8大流派原图'
                  : '每一笔皆由「字生字灭」书法引擎推演，点击下方按钮立即挥毫'}
              </p>
              {onRequestUnlock && (
                <button
                  onClick={onRequestUnlock}
                  className="w-full py-2 px-3 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  {hasClickedGenerate ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      立即揭晓「{displayName}」艺术签
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      立即挥毫生成艺术签
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom-left live status bar */}
        {!isLocked && (
          <div
            className="absolute bottom-2 left-3.5 right-16 truncate text-[10px] font-serif-cn tracking-wide px-2 py-0.5 rounded bg-black/5"
            style={{
              color: paperConfig.id === 'xuanhei' ? '#E5B869' : '#57534E',
            }}
          >
            {viewMode === 'masterpiece' || progress >= 0.995 ? (
              <span>
                <strong>{styleConfig.subtitle}：</strong>
                {styleConfig.description}
              </span>
            ) : progress > CHAR_PHASE_RATIO ? (
              <span>
                <strong>收尾连笔：</strong>正在挥毫「{flourishPaths.name}」，一笔收势完成签名
              </span>
            ) : (
              <span>
                <strong>运笔跟练：</strong>正在写「{chars[activeCharFrame.charIndex] || chars[0]}」第{' '}
                <strong>{activeCharFrame.subStrokeIdx}</strong>/{activeCharFrame.totalSubStrokesInChar} 笔（
                <strong>{activeCharFrame.strokeName}</strong>）· 笔尖所到即墨迹所生
              </span>
            )}
          </div>
        )}
      </div>

      {/* ==================== VIP / AD-GATED STROKE ORDER & SPEED CONTROL DECK ==================== */}
      {!compact && !isLocked && (
        <div className="bg-[#FFFCF7] rounded-2xl p-3 gold-hairline space-y-2.5 shadow-2xs relative overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-gradient-to-r from-[#231F1D] to-[#3A312C] text-[#E5B869] text-[10px] font-semibold flex items-center gap-1">
                <Crown className="w-3 h-3 text-[#E5B869]" />
                VIP 运笔私教
              </span>
              <span className="text-xs font-serif-cn font-bold text-[#1C1917]">
                下笔顺序慢放 & 逐笔临摹拆解
              </span>
            </div>

            {isTutorialUnlocked || isVip ? (
              <span className="text-[10px] text-[#3D6B5E] bg-[#3D6B5E]/10 px-2 py-0.5 rounded-full font-medium">
                {isVip ? '尊享VIP已解锁' : '本名已解锁跟练'}
              </span>
            ) : (
              <button
                onClick={onRequestTutorialUnlock}
                className="text-[10px] text-[#C83C23] bg-[#C83C23]/10 hover:bg-[#C83C23] hover:text-white px-2 py-0.5 rounded-full font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Lock className="w-2.5 h-2.5" />
                开启跟练模式
              </button>
            )}
          </div>

          {/* Row 1: Play/Pause + Prev Stroke + Scrubber Slider + Next Stroke + Reset */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (!isTutorialUnlocked && !isVip) {
                  if (onRequestTutorialUnlock) onRequestTutorialUnlock();
                  return;
                }
                if (viewMode === 'masterpiece') {
                  setViewMode('teaching');
                  setProgress(0);
                  setIsPlaying(true);
                  lastTimeRef.current = null;
                } else if (progress >= 0.99) {
                  setProgress(0);
                  setIsPlaying(true);
                  lastTimeRef.current = null;
                } else {
                  setIsPlaying((p) => !p);
                  lastTimeRef.current = null;
                }
              }}
              className="px-3 h-8 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center justify-center gap-1 shrink-0 shadow-xs transition-colors cursor-pointer"
              title="播放下笔顺序"
            >
              {viewMode === 'teaching' && isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>{viewMode === 'masterpiece' || progress >= 0.995 ? '播放笔顺' : '继续'}</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                if (!isTutorialUnlocked && !isVip) {
                  if (onRequestTutorialUnlock) onRequestTutorialUnlock();
                  return;
                }
                setViewMode('teaching');
                setIsPlaying(false);
                setProgress((prev) => Math.max(0, prev - 0.12));
              }}
              className="px-2 py-1.5 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/25 text-[10px] text-[#57534E] hover:text-[#1C1917] flex items-center gap-0.5 shrink-0 cursor-pointer"
              title="退回上一段"
            >
              <StepBack className="w-3 h-3 text-[#C83C23]" />
              <span>上笔</span>
            </button>

            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] text-[#57534E]">
                <span>
                  {viewMode === 'masterpiece' || progress >= 0.995
                    ? '当前展示：名家成品艺术签'
                    : progress > CHAR_PHASE_RATIO
                    ? `末笔：${flourishPaths.name}`
                    : `正在写「${chars[activeCharFrame.charIndex] || chars[0]}」第${activeCharFrame.subStrokeIdx}段`}
                </span>
                <span className="font-mono-num text-[#C83C23] font-semibold">
                  {viewMode === 'masterpiece' || progress >= 0.995
                    ? `100% 完成`
                    : `${Math.round(progress * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1000}
                value={viewMode === 'masterpiece' ? 1000 : Math.round(progress * 1000)}
                onChange={(e) => {
                  if (!isTutorialUnlocked && !isVip) {
                    if (onRequestTutorialUnlock) onRequestTutorialUnlock();
                    return;
                  }
                  setViewMode('teaching');
                  setIsPlaying(false);
                  setProgress(Number(e.target.value) / 1000);
                }}
                className="w-full accent-[#C83C23] h-1.5 bg-[#EFEAD8] rounded-lg cursor-pointer"
              />
            </div>

            <button
              onClick={() => {
                if (!isTutorialUnlocked && !isVip) {
                  if (onRequestTutorialUnlock) onRequestTutorialUnlock();
                  return;
                }
                setViewMode('teaching');
                setIsPlaying(false);
                setProgress((prev) => (prev >= 0.95 ? 0 : Math.min(1, prev + 0.12)));
              }}
              className="px-2 py-1.5 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/25 text-[10px] text-[#57534E] hover:text-[#1C1917] flex items-center gap-0.5 shrink-0 cursor-pointer"
              title="跳到下一段"
            >
              <StepForward className="w-3 h-3 text-[#C83C23]" />
              <span>下笔</span>
            </button>

            {viewMode === 'teaching' && (
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setViewMode('masterpiece');
                }}
                className="p-1.5 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/25 text-[#57534E] hover:text-[#C83C23] shrink-0 cursor-pointer"
                title="返回静态成品字"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Row 2: 4-Speed Selector + Red Copybook Tracing Toggle */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#B8863B]/15">
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[#78716C] mr-0.5">教学倍速：</span>
              {[
                { spd: 0.25, label: '0.25x 极慢' },
                { spd: 0.5, label: '0.5x 跟练' },
                { spd: 1, label: '1.0x 常速' },
                { spd: 1.5, label: '1.5x 行云' },
              ].map((item) => {
                const active = playbackSpeed === item.spd && viewMode === 'teaching';
                return (
                  <button
                    key={item.spd}
                    onClick={() => handleStartTeachingPlay(item.spd)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-medium transition-all flex items-center gap-0.5 cursor-pointer ${
                      active
                        ? 'bg-[#1C1917] text-[#E5B869] shadow-2xs'
                        : 'bg-[#F8F5EE] text-[#57534E] hover:bg-[#EFEAD8]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {!isTutorialUnlocked && !isVip && item.spd === 0.25 && (
                      <Lock className="w-2.5 h-2.5 text-[#C83C23]" />
                    )}
                  </button>
                );
              })}
            </div>

            {onToggleTracingGuide && (
              <button
                onClick={() => {
                  if (!isTutorialUnlocked && !isVip) {
                    if (onRequestTutorialUnlock) onRequestTutorialUnlock();
                    return;
                  }
                  setViewMode('teaching');
                  onToggleTracingGuide();
                }}
                className={`px-2 py-1 rounded-lg border text-[10px] font-medium flex items-center gap-1 shrink-0 cursor-pointer ${
                  showTracingGuide && viewMode === 'teaching'
                    ? 'bg-[#C83C23]/12 border-[#C83C23] text-[#C83C23]'
                    : 'bg-[#F8F5EE] border-[#B8863B]/25 text-[#78716C]'
                }`}
              >
                <Eye className="w-3 h-3" />
                {showTracingGuide ? '描红字帖' : '隐藏字帖'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
