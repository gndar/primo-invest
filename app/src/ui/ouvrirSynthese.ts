import { createContext } from 'react';

export const OuvrirSynthese = createContext<(() => void) | null>(null);
