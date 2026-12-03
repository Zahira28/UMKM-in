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
      className={`flex items-center bg-white border rounded-xl px-4 focus-within:ring-1 transition-all ${
        invalid ? 'border-red-400 focus-within:ring-red-500' : 'border-gray-200 focus-within:border-[#0d6e42] focus-within:ring-[#0d6e42]'
      }`}
    >
      {prefix && <span className="text-sm font-semibold text-gray-500 pr-2">{prefix}</span>}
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
        className="w-full bg-transparent py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
      />
    </div>
  );
});
