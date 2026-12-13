import { createContext, useContext } from 'react';
import type { Entry } from './nav';

export const EASE = 'cubic-bezier(.22,.8,.24,1)';
export const DURATION = 320;

export const LayerContext = createContext<{ leaving: boolean; animate: boolean; done: () => void }>(
  { leaving: false, animate: false, done: () => {} },
);
/** True while this screen is the one being looked at. */
export const FocusContext = createContext(true);
export const useFocused = () => useContext(FocusContext);

/** Every screen slides in, except a product grown out of its card. */
export const slides = (e: Entry) => !(e.route.name === 'product' && e.route.params.from);
