'use client';
import { useEffect, useState } from 'react';
import styles from './saarthi.module.css';

export function Orb({ size, busy }) {
  return <span aria-hidden="true" className={`${styles.orb} ${busy ? styles.busy : ''}`} style={{ '--size': `${size}px` }}><i /><i /><i /></span>;
}

// Writes the text out letter by letter. Screen readers get the whole line at once.
export function Typed({ text }) {
  const [length, setLength] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setLength(text.length); return undefined; }
    setLength(0);
    const timer = setInterval(() => setLength((n) => {
      if (n >= text.length) clearInterval(timer);
      return n + 1;
    }), 22);
    return () => clearInterval(timer);
  }, [text]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={length < text.length ? styles.caret : ''}>{text.slice(0, length)}</span>
    </>
  );
}
