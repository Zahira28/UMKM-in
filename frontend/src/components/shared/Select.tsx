'use client';

import { Check, ChevronDown } from 'lucide-react';
import { forwardRef, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { borderClass } from './FormField';

export type SelectOption = { value: string; label: string };

type SelectProps = {
  id: string;
  value: string | null;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: SelectOption[];
  placeholder: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

/** Dropdown custom pengganti <select>: daftar pilihan bergaya aplikasi, bisa dipakai dengan keyboard. */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  { id, value, onChange, onBlur, options, placeholder, disabled, invalid, describedBy },
  ref,
) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dropUp, setDropUp] = useState(false);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  const openList = () => {
    if (disabled || options.length === 0) return;
    const rect = rootRef.current?.getBoundingClientRect();
    // Buka ke atas kalau ruang di bawah tidak cukup (mis. field dekat bawah layar ponsel).
    if (rect) setDropUp(window.innerHeight - rect.bottom < 280 && rect.top > window.innerHeight - rect.bottom);
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    onBlur?.();
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    setOpen(false);
    onBlur?.();
  };

  // Klik di luar menutup daftar.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
    // close bergantung pada onBlur dari react-hook-form yang stabil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Pilihan aktif selalu terlihat saat bergerak dengan keyboard.
  useEffect(() => {
    if (!open) return;
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((i) => Math.min(i + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case 'Home':
        e.preventDefault();
        setActive(0);
        break;
      case 'End':
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(active);
        break;
      case 'Escape':
        // Jangan ikut menutup modal di belakangnya.
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case 'Tab':
        close();
        break;
      default:
        // Ketik huruf untuk lompat ke pilihan yang diawali huruf itu.
        if (e.key.length === 1) {
          const key = e.key.toLowerCase();
          const start = active + 1;
          const order = [...options.slice(start), ...options.slice(0, start)];
          const hit = order.find((o) => o.label.toLowerCase().startsWith(key));
          if (hit) setActive(options.indexOf(hit));
        }
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={ref}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white pr-3 pl-3.5 text-left text-sm transition-colors focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-canvas ${
          open
            ? invalid
              ? 'border-red-500 ring-3 ring-red-500/10'
              : 'border-brand ring-3 ring-brand/10'
            : borderClass(invalid ? 'error' : undefined)
        }`}
      >
        <span className={`truncate ${selected ? 'text-ink' : 'text-muted/70'}`}>{selected?.label ?? placeholder}</span>
        <ChevronDown
          aria-hidden
          className={`size-4 shrink-0 text-muted transition-transform duration-200 ease-[var(--ease-out)] ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={id}
          style={{ transformOrigin: dropUp ? 'bottom center' : 'top center' }}
          className={`menu-enter absolute right-0 z-30 w-full min-w-40 max-h-64 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white p-1 shadow-[0_12px_32px_rgba(27,29,25,0.12)] ${
            dropUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                // mousedown dicegah agar fokus tetap di tombol (keyboard tetap jalan).
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(index)}
                onPointerMove={() => setActive(index)}
                className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm transition-colors pointer-coarse:min-h-11 ${
                  index === active ? 'bg-canvas' : ''
                } ${isSelected ? 'font-semibold text-brand' : 'text-ink'}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && <Check aria-hidden className="size-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});
