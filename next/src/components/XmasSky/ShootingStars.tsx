import { useState, useEffect } from 'react';
import styles from './XmasSky.module.css';

type Star = { id: number; top: number; left: number };

export function ShootingStars() {
  const [stars, setStars] = useState<Star[]>([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let id = 0;
    let timer: ReturnType<typeof setTimeout>;

    const spawn = () => {
      if (!document.hidden) {
        const star = {
          id: id++,
          top: Math.random() * 35,
          left: 40 + Math.random() * 55,
        };
        setStars((s) => [...s, star]);
      }
      timer = setTimeout(spawn, 7000 + Math.random() * 8000);
    };

    timer = setTimeout(spawn, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {stars.map((s) => (
        <span
          key={s.id}
          className={styles.star}
          style={{ top: `${s.top}vh`, left: `${s.left}vw` }}
          onAnimationEnd={() =>
            setStars((all) => all.filter((x) => x.id !== s.id))
          }
        />
      ))}
    </>
  );
}
