import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { opacity } from '../tokens/tokens';
import { immobiliserPendantLAppui, play } from './motion';
import styles from './Sheet.module.css';

export function Sheet({ open, title, actions, onRequestClose, children }: { open: boolean; title: string; actions?: ReactNode; onRequestClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onRequestClose);
  close.current = onRequestClose;
  const [shown, setShown] = useState(open);
  const last = useRef({ title, actions, children });
  if (open) last.current = { title, actions, children };
  if (open && !shown) setShown(true);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.removeAttribute('data-closing');
      d.showModal();
      d.focus();
      void play(d, { from: { translate: '0 100%' }, to: { translate: '0 0' }, duration: 'slow', ease: 'out', reduced: 'fade' });
      void play(d, { from: { opacity: 0 }, to: { opacity: opacity.scrim }, duration: 'slow', ease: 'out', reduced: 'fade', pseudoElement: '::backdrop' });
    } else if (!open && d.open) {
      d.setAttribute('data-closing', '');
      const sheet = play(d, { from: { translate: '0 0' }, to: { translate: '0 100%' }, duration: 'base', ease: 'in', reduced: 'fade' });
      const scrim = play(d, { from: { opacity: opacity.scrim }, to: { opacity: 0 }, duration: 'base', ease: 'in', reduced: 'fade', pseudoElement: '::backdrop' });
      void Promise.all([sheet, scrim]).then(() => {
        if (d.hasAttribute('data-closing')) {
          d.close();
          d.removeAttribute('data-closing');
          setShown(false);
        }
      });
    }
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const cancel = (e: Event) => {
      e.preventDefault();
      close.current();
    };
    const click = (e: MouseEvent) => {
      if (e.target === d) close.current();
    };
    d.addEventListener('cancel', cancel);
    d.addEventListener('click', click);
    const liberer = immobiliserPendantLAppui(d);
    return () => {
      d.removeEventListener('cancel', cancel);
      d.removeEventListener('click', click);
      liberer();
    };
  }, []);
  return (
    <dialog ref={ref} tabIndex={-1} className={styles.sheet} aria-label={last.current.title}>
      <div className={styles.inner}>
        <div className={styles.grab} aria-hidden="true">
          <span className={styles.handle} />
        </div>
        <div className={styles.head}>
          <h2 className={styles.title}>{last.current.title}</h2>
          {(open || shown) && last.current.actions && <div className={styles.actions}>{last.current.actions}</div>}
        </div>
        <div className={styles.body}>{(open || shown) && last.current.children}</div>
      </div>
    </dialog>
  );
}
