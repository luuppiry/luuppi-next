'use client';

import { useTheme } from '@/providers/ThemeProvider';
import { use, useLayoutEffect, useRef } from 'react';
import { browser } from 'react-dom';

export default function GalleryClient() {
  use(browser());

  const { setTheme, theme } = useTheme();
  const initialTheme = useRef(theme);

  useLayoutEffect(() => {
    setTheme('dark');

    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => setTheme(initialTheme.current);
  }, [setTheme]);

  return null;
}
