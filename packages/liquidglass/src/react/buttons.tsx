import {
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Kind } from '../core/shaders.ts';
import { placeMenu } from '../core/place.ts';
import { cx, Icon, inert, type Size, useIsoLayoutEffect } from './surface.tsx';

// ---------- state that can be controlled or not ----------

export function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [own, setOwn] = useState(initial);
  const controlled = value !== undefined;
  const current = controlled ? value : own;
  const set = useCallback(
    (v: T) => {
      if (!controlled) setOwn(v);
      onChange?.(v);
    },
    [controlled, onChange],
  );
  return [current, set];
}

// ---------- expanding groups hand their open state to the drops inside ----------

interface ExpandState {
  open: boolean;
  close: () => void;
  autoClose: boolean;
  /** Where items show: when the group is open, or (for the trigger that gives way) when it is closed. */
  showWhen: 'open' | 'closed';
}
const ExpandContext = createContext<ExpandState | null>(null);

/** Whether a drop inside an expanding group should be gone now. */
function useGone(hidden?: boolean, closes?: boolean): { gone: boolean; pick: (() => void) | null } {
  const ctx = useContext(ExpandContext);
  if (!ctx) return { gone: hidden ?? false, pick: null };
  const gone = hidden ?? (ctx.showWhen === 'open' ? !ctx.open : ctx.open);
  return { gone, pick: closes || (ctx.autoClose && ctx.showWhen === 'open') ? ctx.close : null };
}

// ---------- buttons ----------

export interface DropProps {
  /** The kind of glass under it. Default glass. */
  kind?: Exclude<Kind, 'thread' | 'lens'>;
  /** round: a circle; pill: as wide as its label (default). */
  shape?: 'pill' | 'round';
  /** Its height: xs 36px, sm 44px, md 56px (default), lg 64px. */
  size?: Size;
  /** Fills with the danger colour instead of the accent. */
  tone?: 'accent' | 'danger';
  /** Milkier glass, for busy pictures behind it. */
  pale?: boolean;
  /** Gone: the drop melts away (into its group's anchor, if it has one). */
  hidden?: boolean;
  /** Hidden drops of this group melt into this one. */
  anchor?: boolean;
  /** 0 to 1, or true: fills the drop with colour by hand. false: never fills, even when pressed. */
  fill?: number | boolean;
}

function dropAttrs(p: DropProps & { disabled?: boolean; gone: boolean }): Record<string, string | boolean | undefined> {
  return {
    'data-glass': p.kind ?? '',
    'data-shape': p.shape === 'round' ? 'round' : undefined,
    'data-size': p.size && p.size !== 'md' ? p.size : undefined,
    'data-glass-tone': p.tone === 'danger' ? 'danger' : undefined,
    'data-glass-pale': p.pale ? '' : undefined,
    'data-glass-hidden': p.gone ? '' : undefined,
    'data-glass-anchor': p.anchor ? '' : undefined,
    'data-glass-fill': p.fill === undefined ? undefined : p.fill === false ? 'off' : p.fill === true ? '1' : String(p.fill),
    'aria-disabled': p.disabled ? 'true' : undefined,
    inert: inert(Boolean(p.gone)),
  };
}

export interface ButtonProps extends DropProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'hidden'> {
  /** Renders a link instead of a button. */
  href?: string;
  target?: AnchorHTMLAttributes<HTMLAnchorElement>['target'];
  rel?: string;
  /** Fills the drop: a toggle that is on. Sets aria-pressed. */
  pressed?: boolean;
  /** Children go straight into the button, unwrapped (for labels that take turns). */
  bare?: boolean;
  /** Inside a Expand or Popover: pressing it closes it (a Done button). */
  closes?: boolean;
  children?: ReactNode;
}

/** A button on a drop of liquid glass. It leans towards the pointer and squeezes when pressed. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { kind, shape, size, tone, pale, hidden, anchor, fill, pressed, bare, closes, disabled, className, children, href, target, rel, onClick, type, ...rest },
  ref,
) {
  const { gone, pick } = useGone(hidden, closes);
  const attrs = dropAttrs({ kind, shape, size, tone, pale, anchor, fill, disabled, gone });
  const click = (e: MouseEvent<HTMLButtonElement>): void => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
    pick?.();
  };
  const inner = bare ? children : <span>{children}</span>;
  if (href) {
    return (
      <a
        href={disabled ? undefined : href}
        target={target}
        rel={rel}
        className={cx('lg-button', className)}
        {...attrs}
        {...(rest as HTMLAttributes<HTMLAnchorElement>)}
        onClick={click as unknown as (e: MouseEvent<HTMLAnchorElement>) => void}
      >
        {inner}
      </a>
    );
  }
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={cx('lg-button', className)}
      aria-pressed={pressed === undefined ? undefined : pressed}
      {...attrs}
      {...rest}
      onClick={click}
    >
      {inner}
    </button>
  );
});

export interface ToggleProps extends Omit<ButtonProps, 'pressed' | 'onChange'> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** Shown instead of children while it is on. */
  onContent?: ReactNode;
}
/** A button that stays on: its drop fills with colour, and the label turns white. */
export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { pressed, defaultPressed = false, onPressedChange, onContent, children, onClick, ...rest },
  ref,
) {
  const [on, setOn] = useControllable(pressed, defaultPressed, onPressedChange);
  return (
    <Button
      ref={ref}
      {...rest}
      pressed={on}
      bare={onContent !== undefined}
      onClick={(e) => {
        onClick?.(e);
        setOn(!on);
      }}
    >
      {onContent === undefined ? (
        children
      ) : (
        <>
          <span data-lg-when="off">{children}</span>
          <span data-lg-when="on">{onContent}</span>
        </>
      )}
    </Button>
  );
});

export interface ConfirmButtonProps extends Omit<ButtonProps, 'tone' | 'fill'> {
  /** What the button says while it waits for the second press. Default "Delete?". */
  confirmLabel?: ReactNode;
  /** Its accessible name while it waits. */
  confirmAria?: string;
  /** Runs on the second press. */
  onConfirm?: () => void;
  /** How long it waits for the second press, in ms. Default 3500. */
  wait?: number;
}
/** Asks before it acts: the first press widens it and fills it red, the second confirms. */
export const ConfirmButton = forwardRef<HTMLButtonElement, ConfirmButtonProps>(function ConfirmButton(
  { confirmLabel = 'Delete?', confirmAria = 'Press again to confirm', onConfirm, wait = 3500, children, onClick, onKeyDown, className, ...rest },
  ref,
) {
  const [sure, setSure] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const calm = (): void => {
    clearTimeout(timer.current);
    setSure(false);
  };
  return (
    <Button
      ref={ref}
      {...rest}
      className={cx('lg-confirm', className)}
      bare
      tone="danger"
      fill={sure}
      data-glass-fill-fast=""
      data-state={sure ? 'sure' : 'calm'}
      aria-label={sure ? confirmAria : rest['aria-label']}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === 'Escape' && sure) calm();
      }}
      onClick={(e) => {
        onClick?.(e);
        if (sure) {
          calm();
          onConfirm?.();
          return;
        }
        setSure(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setSure(false), wait);
      }}
    >
      <span data-lg-when="calm" data-on={sure ? undefined : ''}>
        {children}
      </span>
      <span data-lg-when="sure" data-on={sure ? '' : undefined}>
        {confirmLabel}
      </span>
    </Button>
  );
});

export interface ProgressButtonProps extends Omit<ButtonProps, 'fill'> {
  /** null at rest, 0 to 1 while working, 'done' when finished. */
  progress: number | 'done' | null;
  /** What it says when done. Default a tick and "Saved". */
  doneLabel?: ReactNode;
}
/** A button that becomes a round flask and fills with colour while work runs: Save, Upload, Export. */
export const ProgressButton = forwardRef<HTMLButtonElement, ProgressButtonProps>(function ProgressButton(
  { progress, doneLabel, children, className, ...rest },
  ref,
) {
  const state = progress === null ? 'idle' : progress === 'done' ? 'done' : 'busy';
  const level = typeof progress === 'number' ? Math.max(0.02, Math.min(1, progress)) : progress === 'done' ? 1 : undefined;
  const pct = `${Math.round((typeof progress === 'number' ? (level ?? 0) : 0) * 100)}%`;
  const on = (s: string): '' | undefined => (s === state ? '' : undefined);
  return (
    <Button
      ref={ref}
      {...rest}
      className={cx('lg-progress', className)}
      bare
      fill={level}
      data-lg="progress"
      data-state={state}
      aria-busy={state === 'busy' ? true : undefined}
    >
      <span data-lg-when="idle" data-on={on('idle')}>
        {children}
      </span>
      <span data-lg-when="busy" data-on={on('busy')} className="lg-percent" data-text={pct}>
        {pct}
      </span>
      <span data-lg-when="done" data-on={on('done')}>
        {doneLabel ?? (
          <>
            <Icon name="tick" size={20} />
            Saved
          </>
        )}
      </span>
    </Button>
  );
});

// ---------- groups ----------

export interface GroupProps extends HTMLAttributes<HTMLDivElement> {
  /** How readily the drops run together, in pixels. Default 10. */
  merge?: number;
  /** How much more they join for a moment after a change. Default 30. */
  runny?: number;
  /** 0 to 1, or true: the whole group fills with colour, as one shape. */
  flood?: number | boolean;
  /** The kind of glass for the whole group. */
  kind?: Exclude<Kind, 'lens'>;
  direction?: 'row' | 'column';
  children?: ReactNode;
}
/** Drops that run together like liquid: a toolbar, a row of buttons. */
export const Group = forwardRef<HTMLDivElement, GroupProps>(function Group(
  { merge, runny, flood, kind, direction, className, children, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cx('lg-group', className)}
      data-glass-group={kind ?? ''}
      data-glass-merge={merge}
      data-glass-runny={runny}
      data-glass-flood={flood === undefined || flood === false ? undefined : flood === true ? '1' : String(flood)}
      data-direction={direction === 'column' ? 'column' : undefined}
      {...rest}
    >
      {children}
    </div>
  );
});

export interface ExpandProps extends Omit<GroupProps, 'onChange'> {
  /** The button that opens it. */
  trigger: ReactNode;
  /** The trigger's accessible name. */
  triggerLabel?: string;
  /** The trigger's shape. Default round. */
  triggerShape?: 'pill' | 'round';
  /** The trigger gives way to the items while open (like "Edit clip" turning into its tools). */
  replace?: boolean;
  /** Picking an item, pressing Escape or pressing elsewhere closes it. Default true unless `replace`. */
  autoClose?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
/** A button whose drop pours out into a row of buttons, and gathers them back in. */
export const Expand = forwardRef<HTMLDivElement, ExpandProps>(function Expand(
  { trigger, triggerLabel, triggerShape = 'round', replace = false, autoClose, open, defaultOpen = false, onOpenChange, children, className, onKeyDown, ...rest },
  ref,
) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange);
  const closes = autoClose ?? !replace;
  const root = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(false), [setOpen]);
  useEffect(() => {
    if (!isOpen || !closes) return;
    const away = (e: PointerEvent): void => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [isOpen, closes, setOpen]);
  return (
    <Group
      ref={(node) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      {...rest}
      className={cx('lg-expand', className)}
      data-open={isOpen ? '' : undefined}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === 'Escape' && isOpen) {
          setOpen(false);
          root.current?.querySelector<HTMLElement>('[data-lg-trigger]')?.focus();
        }
      }}
    >
      <Button
        shape={triggerShape}
        anchor
        hidden={replace ? isOpen : false}
        data-lg-trigger=""
        aria-expanded={isOpen}
        aria-label={triggerLabel}
        onClick={() => setOpen(!isOpen)}
      >
        {trigger}
      </Button>
      <ExpandContext.Provider value={{ open: isOpen, close, autoClose: closes, showWhen: 'open' }}>{children}</ExpandContext.Provider>
    </Group>
  );
});

export interface PopoverProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** What the round button shows. Default the three dots. */
  trigger?: ReactNode;
  /** The button's accessible name. Default "Menu". */
  label?: string;
  /** Which edge of the button the panel lines up with. */
  align?: 'start' | 'end';
  /** Where the panel opens. Default auto: below when it fits, else above. */
  side?: 'auto' | 'top' | 'bottom';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Frosted glass (default) or plain glass. */
  kind?: 'frost' | 'glass';
  /** Height on the controls' scale: xs 36, sm 44, md 56 (default), lg 64 px. */
  size?: Size;
  children?: ReactNode;
}
/** A round button whose frosted glass grows into a menu panel. */
export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover(
  { trigger, label = 'Menu', align = 'end', side = 'auto', open, defaultOpen = false, onOpenChange, kind = 'frost', size, children, className, ...rest },
  ref,
) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange);
  const root = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(false), [setOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const away = (e: PointerEvent): void => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [isOpen, setOpen]);
  useIsoLayoutEffect(() => {
    const panel = root.current?.querySelector<HTMLElement>(':scope > .lg-panel');
    if (isOpen && panel) placeMenu(panel);
  }, [isOpen, side, align]);
  useEffect(() => {
    if (isOpen) root.current?.querySelector<HTMLElement>('.lg-panel .lg-menu-item')?.focus({ preventScroll: true });
  }, [isOpen]);
  return (
    <div
      ref={(node) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      className={cx('lg-popover', className)}
      data-glass-group={kind}
      data-glass-merge="8"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          setOpen(false);
          root.current?.querySelector<HTMLElement>('[data-lg-trigger]')?.focus();
        }
      }}
      {...rest}
    >
      <Button kind={kind} shape="round" size={size} anchor data-lg-trigger="" aria-label={label} aria-expanded={isOpen} aria-haspopup="menu" onClick={() => setOpen(!isOpen)}>
        {trigger ?? <Icon name="more" />}
      </Button>
      <div
        className="lg-panel"
        role="menu"
        data-glass={kind}
        data-glass-hidden={isOpen ? undefined : ''}
        inert={inert(!isOpen)}
        data-align={align === 'start' ? 'start' : undefined}
        data-side={side === 'auto' ? undefined : side}
      >
        <ExpandContext.Provider value={{ open: isOpen, close, autoClose: true, showWhen: 'open' }}>{children}</ExpandContext.Provider>
      </div>
    </div>
  );
});

export interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  children?: ReactNode;
}
/** A row in a popover's menu. Picking it closes the menu. */
export const MenuItem = forwardRef<HTMLButtonElement, MenuItemProps>(function MenuItem(
  { href, className, children, onClick, ...rest },
  ref,
) {
  const ctx = useContext(ExpandContext);
  const pick = (e: MouseEvent<HTMLButtonElement>): void => {
    onClick?.(e);
    ctx?.close();
  };
  if (href) {
    return (
      <a role="menuitem" href={href} className={cx('lg-menu-item', className)} onClick={pick as unknown as (e: MouseEvent<HTMLAnchorElement>) => void}>
        {children}
      </a>
    );
  }
  return (
    <button ref={ref} type="button" role="menuitem" className={cx('lg-menu-item', className)} {...rest} onClick={pick}>
      {children}
    </button>
  );
});
