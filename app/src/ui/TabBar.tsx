import { Icon } from './Icon';
import type { IconName } from './icons';
import styles from './TabBar.module.css';

export type TabItem<T extends string> = { readonly value: T; readonly label: string; readonly icon: IconName };

export function TabBar<T extends string>({ items, current, onSelect }: { items: readonly TabItem<T>[]; current: T; onSelect: (value: T) => void }) {
  return (
    <nav className={styles.bar} aria-label="Navigation principale">
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.value} className={styles.cell}>
            <button type="button" className={styles.item} aria-current={item.value === current ? 'page' : undefined} onClick={() => onSelect(item.value)}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
