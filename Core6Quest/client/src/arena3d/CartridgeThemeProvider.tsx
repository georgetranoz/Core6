import React, { createContext, useContext } from 'react';
import type { CartridgeThemeId } from '@core6/shared-types';

export interface CartridgeVisualTheme {
  id: CartridgeThemeId;
  label: string;
  skyColor: string;
  fogColor: string;
  groundColor: string;
  gridLineColor: string;
  accentHex: string;
  amberHex: string;
  ambientLightColor: string;
  keyLightColor: string;
  rimLightColor: string;
  vanColor: string;
  barrierColor: string;
  sedanColor: string;
  badgeClass: string;
}

const THEMES: Record<CartridgeThemeId, CartridgeVisualTheme> = {
  lumenos_noir: {
    id: 'lumenos_noir',
    label: 'Lumenos Noir (Sydney)',
    skyColor: '#060a14',
    fogColor: '#081020',
    groundColor: '#131d33',
    gridLineColor: '#254b7a',
    accentHex: '#38bdf8',
    amberHex: '#f59e0b',
    ambientLightColor: '#64748b',
    keyLightColor: '#f59e0b',
    rimLightColor: '#38bdf8',
    vanColor: '#475569',
    barrierColor: '#64748b',
    sedanColor: '#334155',
    badgeClass: 'border-cyan-400/40 bg-cyan-950/60 text-cyan-200',
  },
  '5e_vault': {
    id: '5e_vault',
    label: '5E Torchlit Vault',
    skyColor: '#120b07',
    fogColor: '#1a1009',
    groundColor: '#1c1917',
    gridLineColor: '#57432a',
    accentHex: '#fbbf24',
    amberHex: '#fb923c',
    ambientLightColor: '#785a3a',
    keyLightColor: '#fb923c',
    rimLightColor: '#fbbf24',
    vanColor: '#57534e',
    barrierColor: '#44403c',
    sedanColor: '#292524',
    badgeClass: 'border-amber-400/40 bg-amber-950/60 text-amber-200',
  },
};

const CartridgeThemeContext = createContext<CartridgeVisualTheme>(THEMES.lumenos_noir);

export function CartridgeThemeProvider({
  themeId,
  children,
}: {
  themeId: CartridgeThemeId;
  children: React.ReactNode;
}) {
  return (
    <CartridgeThemeContext.Provider value={THEMES[themeId] ?? THEMES.lumenos_noir}>
      {children}
    </CartridgeThemeContext.Provider>
  );
}

export function useCartridgeTheme(): CartridgeVisualTheme {
  return useContext(CartridgeThemeContext);
}
