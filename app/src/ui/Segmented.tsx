import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import styles from './Segmented.module.css';

export function Segmented<V extends string>({ legend, options, value, onChange, fill = false }: { legend: string; options: readonly { value: V; label: string }[]; value: V; onChange: (v: V) => void; fill?: boolean }) {
  const name = useId();
  const index = options.findIndex((o) => o.value === value);
  const rail = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState({ start: 0, size: 0 });
  useLayoutEffect(() => {
    const el = rail.current;
    if (!el) return;
    const measure = () => {
      const s = el.querySelectorAll<HTMLElement>(`.${styles.segment}`)[index];
      const next = s ? { start: s.offsetLeft, size: s.offsetWidth } : { start: 0, size: 0 };
      setThumb((t) => (t.start === next.start && t.size === next.size ? t : next));
    };
    measure();
    const o = new ResizeObserver(measure);
    o.observe(el);
    return () => o.disconnect();
  }, [index, options]);
  return (
    <fieldset className={fill ? `${styles.root} ${styles.fill}` : styles.root}>
      <legend className={styles.legend}>{legend}</legend>
      <div ref={rail} className={styles.rail} style={{ '--local-thumb-start': thumb.start, '--local-thumb-size': thumb.size } as CSSProperties}>
        {index >= 0 && thumb.size > 0 && <span className={styles.thumb} aria-hidden="true" />}
        {options.map((o) => (
          <label key={o.value} className={styles.segment}>
            <input className={styles.input} type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span className={styles.text} data-text={o.label}>
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
