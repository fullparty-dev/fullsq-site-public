'use client';

import { createContext, useContext, ReactNode } from 'react';
import { COLORS, CSS_VARIABLES, COLOR_GUIDE } from '@/lib/constants/colors';

interface ColorContextType {
  colors: typeof COLORS;
  cssVariables: typeof CSS_VARIABLES;
  colorGuide: typeof COLOR_GUIDE;
}

const ColorContext = createContext<ColorContextType | undefined>(undefined);

interface ColorProviderProps {
  children: ReactNode;
}

export function ColorProvider({ children }: ColorProviderProps) {
  const value: ColorContextType = {
    colors: COLORS,
    cssVariables: CSS_VARIABLES,
    colorGuide: COLOR_GUIDE,
  };

  return (
    <ColorContext.Provider value={value}>
      {children}
    </ColorContext.Provider>
  );
}

export function useColors() {
  const context = useContext(ColorContext);
  if (context === undefined) {
    throw new Error('useColors must be used within a ColorProvider');
  }
  return context;
}

/**
 * 色設定をCSS変数として適用するコンポーネント
 */
export function ColorVariables() {
  const { cssVariables } = useColors();
  
  const style = Object.entries(cssVariables).reduce((acc, [key, value]) => {
    acc[key] = value;
    return acc;
  }, {} as Record<string, string>);

  return (
    <style jsx global>{`
      :root {
        ${Object.entries(style)
          .map(([key, value]) => `${key}: ${value};`)
          .join('\n        ')}
      }
    `}</style>
  );
}
