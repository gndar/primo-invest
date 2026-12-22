import { createContext, use, useEffect, useRef, type ReactNode } from 'react';

export const FocusSurTitre = createContext(false);

export function TitreEcran({ className, children }: { className: string | undefined; children: ReactNode }) {
  const titre = useRef<HTMLHeadingElement>(null);
  const focus = useRef(use(FocusSurTitre));
  useEffect(() => {
    if (focus.current && document.activeElement === document.body) titre.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={titre} className={className} tabIndex={-1}>
      {children}
    </h1>
  );
}
