import { icon } from '../tokens/tokens';
import { ICON_BOX, iconPaths, type IconName } from './icons';

export function Icon({ name, size = 'chrome' }: { name: IconName; size?: keyof typeof icon.size }) {
  const px = icon.size[size];
  return (
    <svg width={px} height={px} viewBox={`0 0 ${ICON_BOX} ${ICON_BOX}`} fill="none" stroke="currentColor" strokeWidth={icon.stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  );
}
