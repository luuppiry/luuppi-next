'use client';
import { useEffect } from 'react';

export default function ScrollListener() {
  useEffect(() => {
    const onScroll = () => {
      document.documentElement.dataset.scrolled = String(window.scrollY > 100);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return null;
}
