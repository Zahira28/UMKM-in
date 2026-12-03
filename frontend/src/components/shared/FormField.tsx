import { Button } from './Button';
import { forwardRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

const INPUT =
  'w-full rounded-xl border bg-white px-3.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:outline-none focus-visible:outline-none disabled:bg-canvas';

export function borderClass(error?: string) {
  return error ? 'border-red-400 focus:border-red-500 focus:ring-3 focus:ring-red-500/10' : 'border-line focus:border-brand focus:ring-3 focus:ring-brand/10';
}

export function FieldShell({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string; hint?: ReactNode };

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { id, label, error, hint, className = '', ...props },
  ref,
) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint}>
      <input
        ref={ref}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${INPUT} h-11 ${borderClass(error)} ${className}`}
        {...props}
      />
    </FieldShell>
  );
});

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string; error?: string; hint?: ReactNode };

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { id, label, error, hint, className = '', ...props },
  ref,
) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint}>
      <textarea
        ref={ref}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${INPUT} min-h-28 max-h-80 resize-none py-3 leading-relaxed [field-sizing:content] ${borderClass(error)} ${className}`}
        {...props}
      />
    </FieldShell>
  );
});

export function SubmitButton({ pending, pendingLabel, children }: { pending: boolean; pendingLabel: string; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" pending={pending} className="w-full">
      {pending ? pendingLabel : children}
    </Button>
  );
}

/** Pesan error form tingkat atas (mis. kredensial salah), tampil di atas tombol kirim. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-[13px] text-red-700">
      {message}
    </p>
  );
}
