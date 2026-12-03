'use client';

import { forwardRef } from 'react';
import { formatNumber } from '@/src/lib/format';

type NumberInputProps = {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  prefix?: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
};

/** Angka tampil terformat ("35.000") sementara nilai yang disimpan tetap angka mentah. Kosong = null, bukan 0. */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  { id, value, onChange, onBlur, prefix, placeholder, invalid, describedBy },
  ref,
) {
  return (
    <div
      className={`flex h-11 items-center rounded-xl border bg-white px-3.5 transition-colors ${
        invalid ? 'border-red-400 focus-within:border-red-500 focus-within:ring-3 focus-within:ring-red-500/10' : 'border-line focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/10'
      }`}
    >
      {prefix && <span className="pr-2 text-sm text-muted">{prefix}</span>}
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value == null ? '' : formatNumber(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
          onChange(digits === '' ? null : Number(digits));
        }}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className="h-full w-full bg-transparent text-sm placeholder:text-muted/70 focus:outline-none focus-visible:outline-none"
      />
    </div>
  );
});
