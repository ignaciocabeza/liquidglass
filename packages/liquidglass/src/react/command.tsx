import { type CommandMenu as Menu, commandMenu } from '../core/command.ts';
import { closeDialog, wireDialog } from '../core/dialog.ts';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { cx, Icon, Surface } from './surface.tsx';

export interface CommandItem {
  label: string;
  /** A word or two at the right: its group, a shortcut. */
  hint?: string;
  /** More words it is found by. */
  keywords?: string;
  /** Followed when chosen. Or give `value`, reported through onSelect. */
  href?: string;
  value?: string;
  /** Shows only once something is typed. */
  searchOnly?: boolean;
}
export interface CommandMenuProps {
  items: CommandItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** An item was chosen. Items with an href are followed after this. */
  onSelect?: (value: string, item: CommandItem) => void;
  /** ⌘K, Ctrl+K and "/" open and close it. */
  shortcut?: boolean;
  placeholder?: string;
  /** Its accessible name. */
  label?: string;
  /** What it says when nothing matches. */
  empty?: ReactNode;
  className?: string;
}

/**
 * A command menu (⌘K): a liquid dialog that pours out of what opened it, with a
 * search over places and actions. Arrow keys move a drop of glass down the matches.
 */
export function CommandMenu({ items, open, onOpenChange, onSelect, shortcut = false, placeholder = 'Search', label = 'Search', empty = 'Nothing matches.', className }: CommandMenuProps): ReactNode {
  const ref = useRef<HTMLDialogElement | null>(null);
  const menu = useRef<Menu | null>(null);
  const uid = useId();
  const latest = useRef({ items, open, onOpenChange, onSelect });
  latest.current = { items, open, onOpenChange, onSelect };

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    menu.current = commandMenu(d);
    const unwire = wireDialog(d, () => latest.current.onOpenChange(false));
    const chosen = (e: Event): void => {
      const { value, href } = (e as CustomEvent<{ value: string; href?: string }>).detail;
      const item = latest.current.items.find((i) => (i.value ?? i.href) === value || (href && i.href === href));
      if (item) latest.current.onSelect?.(item.value ?? item.href ?? '', item);
      if (!href) latest.current.onOpenChange(false);
    };
    const closed = (): void => {
      if (latest.current.open) latest.current.onOpenChange(false);
    };
    d.addEventListener('lg-select', chosen);
    d.addEventListener('close', closed);
    return () => {
      unwire();
      d.removeEventListener('lg-select', chosen);
      d.removeEventListener('close', closed);
      menu.current?.destroy();
      menu.current = null;
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d || !menu.current) return;
    if (open) menu.current.open(document.activeElement);
    else void closeDialog(d);
  }, [open]);

  useEffect(() => {
    if (!shortcut) return;
    const key = (e: KeyboardEvent): void => {
      const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        latest.current.onOpenChange(!latest.current.open);
      } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !latest.current.open) {
        e.preventDefault();
        latest.current.onOpenChange(true);
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [shortcut]);

  return (
    <dialog ref={ref} className={cx('lg-dialog', 'lg-root', 'lg-command', className)} aria-label={label} data-lg-manual="">
      <div className="lg-command-field">
        <Icon name="search" size={20} />
        <input className="lg-command-input" type="text" role="combobox" aria-expanded="true" aria-controls={`${uid}-list`} aria-autocomplete="list" aria-label={label} placeholder={placeholder} autoComplete="off" spellCheck={false} />
        <kbd>esc</kbd>
      </div>
      <Surface className="lg-command-results">
        <div className="lg-command-scroll">
          <span className="lg-command-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep" aria-hidden="true" />
          <ul id={`${uid}-list`} className="lg-command-list" role="listbox" aria-label="Results">
            {items.map((item, i) => (
              <li
                key={item.value ?? item.href ?? i}
                id={`${uid}-${i}`}
                role="option"
                aria-selected="false"
                data-value={item.value}
                data-href={item.href}
                data-keywords={item.keywords}
                data-search-only={item.searchOnly ? '' : undefined}
              >
                <span className="lg-command-label">{item.label}</span>
                {item.hint && <span className="lg-command-hint">{item.hint}</span>}
              </li>
            ))}
          </ul>
          <p className="lg-command-empty" hidden>
            {empty}
          </p>
        </div>
      </Surface>
    </dialog>
  );
}
