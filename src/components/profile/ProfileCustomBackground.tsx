import React, { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Svg, { Circle, Defs, G, Line, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

export type ProfileBgPattern =
  | 'sunburst'
  | 'polka_dots'
  | 'bubbles'
  | 'stripes'
  | 'checker'
  | 'zigzag';

export interface ProfileBgTheme {
  id: string;
  name: string;
  primary: string;
  middle: string;
  dark: string;
  accentColor: string;
}

export const PROFILE_BG_THEMES: ProfileBgTheme[] = [
  {
    id: 'ocean_blue',
    name: 'Okyanus Mavisi',
    primary: '#3B82F6',
    middle: '#1D4ED8',
    dark: '#0F172A',
    accentColor: '#60A5FA',
  },
  {
    id: 'nebula_purple',
    name: 'Gece Moru',
    primary: '#A855F7',
    middle: '#7C3AED',
    dark: '#0F172A',
    accentColor: '#C084FC',
  },
  {
    id: 'sunset_orange',
    name: 'Günbatımı',
    primary: '#F59E0B',
    middle: '#EA580C',
    dark: '#0F172A',
    accentColor: '#FBBF24',
  },
  {
    id: 'neon_pink',
    name: 'Neon Çilek',
    primary: '#EC4899',
    middle: '#BE185D',
    dark: '#0F172A',
    accentColor: '#F472B6',
  },
  {
    id: 'emerald_mint',
    name: 'Zümrüt Yeşili',
    primary: '#10B981',
    middle: '#059669',
    dark: '#0F172A',
    accentColor: '#34D399',
  },
  {
    id: 'carbon_dark',
    name: 'Derin Karbon',
    primary: '#475569',
    middle: '#1E293B',
    dark: '#020617',
    accentColor: '#94A3B8',
  },
  {
    id: 'electric_yellow',
    name: 'Güneş Sarısı',
    primary: '#FACC15',
    middle: '#D97706',
    dark: '#1E1B4B',
    accentColor: '#FDE047',
  },
  {
    id: 'crimson_red',
    name: 'Volkan Kırmızısı',
    primary: '#EF4444',
    middle: '#B91C1C',
    dark: '#0F172A',
    accentColor: '#F87171',
  },
];

export interface PatternOption {
  id: ProfileBgPattern;
  name: string;
  emoji: string;
  description: string;
}

export const PROFILE_PATTERNS: PatternOption[] = [
  { id: 'sunburst', name: 'Güneş Işınları', emoji: '🌟', description: 'Retro pop-art ışınları' },
  { id: 'polka_dots', name: 'Benekler', emoji: '🔘', description: 'Çizgi roman halftone' },
  { id: 'bubbles', name: 'Kabarcıklar', emoji: '🫧', description: 'Neşeli baloncuklar' },
  { id: 'stripes', name: 'Hız Çizgileri', emoji: '⚡', description: 'Dinamik manga çizgileri' },
  { id: 'checker', name: 'Dama Karoları', emoji: '🏁', description: 'Kontrastlı dama deseni' },
  { id: 'zigzag', name: 'Zikzak Dalgalar', emoji: '〰️', description: 'Retro pop-art zikzak ritmi' },
];

const BG_PATTERN_STORAGE_KEY = 'memeini_profile_bg_pattern';
const BG_THEME_STORAGE_KEY = 'memeini_profile_bg_theme';

export async function getStoredBgSettings(): Promise<{ pattern: ProfileBgPattern; themeId: string }> {
  try {
    if (Platform.OS === 'web') {
      const p = typeof localStorage !== 'undefined' ? localStorage.getItem(BG_PATTERN_STORAGE_KEY) : null;
      const t = typeof localStorage !== 'undefined' ? localStorage.getItem(BG_THEME_STORAGE_KEY) : null;
      let pattern: ProfileBgPattern = (p as ProfileBgPattern) || 'sunburst';
      if ((pattern as any) === 'clean_glow') pattern = 'zigzag';
      return {
        pattern,
        themeId: t || 'ocean_blue',
      };
    } else {
      const p = await SecureStore.getItemAsync(BG_PATTERN_STORAGE_KEY);
      const t = await SecureStore.getItemAsync(BG_THEME_STORAGE_KEY);
      let pattern: ProfileBgPattern = (p as ProfileBgPattern) || 'sunburst';
      if ((pattern as any) === 'clean_glow') pattern = 'zigzag';
      return {
        pattern,
        themeId: t || 'ocean_blue',
      };
    }
  } catch {
    return { pattern: 'sunburst', themeId: 'ocean_blue' };
  }
}

export async function saveStoredBgSettings(pattern: ProfileBgPattern, themeId: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(BG_PATTERN_STORAGE_KEY, pattern);
        localStorage.setItem(BG_THEME_STORAGE_KEY, themeId);
      }
    } else {
      await SecureStore.setItemAsync(BG_PATTERN_STORAGE_KEY, pattern);
      await SecureStore.setItemAsync(BG_THEME_STORAGE_KEY, themeId);
    }
  } catch (e) {
    console.warn('Failed to save background settings:', e);
  }
}

interface ProfileCustomBackgroundProps {
  pattern?: ProfileBgPattern;
  themeId?: string;
  previewMode?: boolean;
}

export const ProfileCustomBackground: React.FC<ProfileCustomBackgroundProps> = ({
  pattern = 'sunburst',
  themeId = 'ocean_blue',
  previewMode = false,
}) => {
  const activeTheme = useMemo(
    () => PROFILE_BG_THEMES.find((t) => t.id === themeId) || PROFILE_BG_THEMES[0],
    [themeId]
  );

  const numRays = 20;
  const centerX = 250;
  const centerY = 380;
  const radius = 950;

  const rays = useMemo(() => {
    const arr = [];
    for (let i = 0; i < numRays; i++) {
      if (i % 2 === 0) {
        const angle1 = (i * 2 * Math.PI) / numRays;
        const angle2 = ((i + 1) * 2 * Math.PI) / numRays;
        const x1 = centerX + radius * Math.cos(angle1);
        const y1 = centerY + radius * Math.sin(angle1);
        const x2 = centerX + radius * Math.cos(angle2);
        const y2 = centerY + radius * Math.sin(angle2);
        arr.push(`${centerX},${centerY} ${x1},${y1} ${x2},${y2}`);
      }
    }
    return arr;
  }, []);

  const dots = useMemo(() => {
    const arr: { x: number; y: number; r: number }[] = [];
    for (let x = 20; x <= 480; x += 38) {
      for (let y = 20; y <= 880; y += 38) {
        arr.push({ x, y, r: 4 });
      }
    }
    return arr;
  }, []);

  const bubbles = useMemo(
    () => [
      { cx: 60, cy: 90, r: 42 },
      { cx: 440, cy: 120, r: 56 },
      { cx: 200, cy: 180, r: 24 },
      { cx: 80, cy: 290, r: 35 },
      { cx: 430, cy: 320, r: 48 },
      { cx: 280, cy: 370, r: 65 },
      { cx: 120, cy: 460, r: 28 },
      { cx: 380, cy: 490, r: 38 },
      { cx: 50, cy: 620, r: 52 },
      { cx: 450, cy: 650, r: 32 },
      { cx: 220, cy: 690, r: 45 },
      { cx: 110, cy: 780, r: 36 },
      { cx: 370, cy: 810, r: 60 },
      { cx: 250, cy: 880, r: 25 },
      { cx: 490, cy: 860, r: 40 },
    ],
    []
  );

  const stripes = useMemo(() => {
    const arr = [];
    for (let x = -400; x <= 900; x += 55) {
      arr.push({ x1: x, y1: -50, x2: x + 400, y2: 950 });
    }
    return arr;
  }, []);

  const checkerSquares = useMemo(() => {
    const arr: { x: number; y: number; isWhite: boolean }[] = [];
    const size = 38;
    for (let x = 0; x < 500; x += size) {
      for (let y = 0; y < 900; y += size) {
        const col = Math.floor(x / size);
        const row = Math.floor(y / size);
        arr.push({ x, y, isWhite: (col + row) % 2 === 0 });
      }
    }
    return arr;
  }, []);

  const zigzags = useMemo(() => {
    const rows: { d: string; key: number }[] = [];
    const toothHalfWidth = 25;
    const amp = 13;
    let idx = 0;
    for (let y = 15; y <= 915; y += 44) {
      let d = `M -25 ${y}`;
      let up = true;
      for (let x = -25; x <= 525; x += toothHalfWidth) {
        const nextY = up ? y - amp : y + amp;
        d += ` L ${x + toothHalfWidth} ${nextY}`;
        up = !up;
      }
      rows.push({ d, key: idx++ });
    }
    return rows;
  }, []);

  const gradId = previewMode ? `profileGrad_prev_${themeId}` : `profileGrad_${themeId}`;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 500 900" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="38%" r="65%">
            <Stop offset="0%" stopColor={activeTheme.primary} />
            <Stop offset="55%" stopColor={activeTheme.middle} />
            <Stop offset="100%" stopColor={activeTheme.dark} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="500" height="900" fill={`url(#${gradId})`} />

        {pattern === 'sunburst' &&
          rays.map((points, idx) => (
            <Polygon key={idx} points={points} fill="rgba(255, 255, 255, 0.065)" />
          ))}

        {pattern === 'polka_dots' &&
          dots.map((d, idx) => (
            <Circle key={idx} cx={d.x} cy={d.y} r={d.r} fill="rgba(255, 255, 255, 0.14)" />
          ))}

        {pattern === 'bubbles' &&
          bubbles.map((b, idx) => (
            <G key={idx}>
              <Circle
                cx={b.cx}
                cy={b.cy}
                r={b.r}
                fill="rgba(255, 255, 255, 0.10)"
                stroke="rgba(255, 255, 255, 0.24)"
                strokeWidth={2}
              />
              <Circle
                cx={b.cx - b.r * 0.3}
                cy={b.cy - b.r * 0.3}
                r={Math.max(2, b.r * 0.18)}
                fill="rgba(255, 255, 255, 0.40)"
              />
            </G>
          ))}

        {pattern === 'stripes' &&
          stripes.map((s, idx) => (
            <Line
              key={idx}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              stroke="rgba(255, 255, 255, 0.09)"
              strokeWidth={20}
            />
          ))}

        {pattern === 'checker' &&
          checkerSquares.map((sq, idx) => (
            <Rect
              key={idx}
              x={sq.x}
              y={sq.y}
              width={38}
              height={38}
              fill={sq.isWhite ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.22)'}
            />
          ))}

        {pattern === 'zigzag' &&
          zigzags.map((z) => (
            <G key={z.key}>
              <Path
                d={z.d}
                stroke="rgba(0, 0, 0, 0.20)"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                transform="translate(0, 3)"
              />
              <Path
                d={z.d}
                stroke="rgba(255, 255, 255, 0.17)"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </G>
          ))}
      </Svg>
    </View>
  );
};
