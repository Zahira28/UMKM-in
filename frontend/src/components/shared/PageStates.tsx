// Loading, error, luring, tanpa akses, dan kosong. Setiap state mengisi ruang kontennya
// dengan pesan di tengah (flex-1), bukan tinggi tetap.
import type { ComponentType, ReactNode } from 'react';
import { AlertCircle, Inbox, Lock, RotateCw, WifiOff } from 'lucide-react';
import { ApiError } from '@/src/lib/apiClient';

type Layout = 'page' | 'section';

const fill: Record<Layout, string> = {
  page: 'flex w-full flex-1 flex-col min-h-[50dvh]',
  section: 'flex h-full min-h-48 w-full flex-1 flex-col',
};

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`skeleton rounded-2xl ${className}`} />;
}

type StateProps = {
  icon: ComponentType<{ className?: string }>;
  iconClassName?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  layout?: Layout;
  role?: 'alert';
};

function StateFrame({ icon: Icon, iconClassName = 'text-gray-400', title, description, action, layout = 'page', role }: StateProps) {
  return (
    <div role={role} className={`${fill[layout]} items-center justify-center gap-3 p-6 text-center`}>
      <Icon className={`size-9 ${iconClassName}`} aria-hidden />
      <div className="max-w-md space-y-1">
        <p className="font-bold text-gray-900">{title}</p>
        {description && <p className="text-sm text-gray-500 leading-relaxed">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function RetryButton({ onRetry }: { onRetry: () => void }) {
  return (
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-800 transition-colors hover:bg-gray-50"
    >
      <RotateCw className="size-4" aria-hidden />
      Coba lagi
    </button>
  );
}

/** Memilih tampilan error, luring, atau tanpa akses dari ApiError.kind. */
export function ErrorState({
  title = 'Data gagal dimuat',
  error,
  onRetry,
  layout,
}: {
  title?: string;
  error: unknown;
  onRetry?: () => void;
  layout?: Layout;
}) {
  const apiError = error instanceof ApiError ? error : new ApiError('unknown', null, error);
  const retry = onRetry && <RetryButton onRetry={onRetry} />;

  if (apiError.kind === 'offline') {
    return <StateFrame role="alert" icon={WifiOff} title="Kamu sedang luring" description={apiError.message} action={retry} layout={layout} />;
  }
  if (apiError.kind === 'unauthorized' || apiError.kind === 'forbidden') {
    return <StateFrame role="alert" icon={Lock} title="Tidak ada akses" description={apiError.message} layout={layout} />;
  }
  if (apiError.kind === 'not_found') {
    return <StateFrame role="alert" icon={Inbox} title={title} description={apiError.message} layout={layout} />;
  }
  return (
    <StateFrame
      role="alert"
      icon={AlertCircle}
      iconClassName="text-red-500"
      title={title}
      description={apiError.message}
      action={retry}
      layout={layout}
    />
  );
}

export function EmptyState({
  icon = Inbox,
  ...props
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  layout?: Layout;
}) {
  return <StateFrame icon={icon} {...props} />;
}

export function NoAccessState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <StateFrame icon={Lock} title={title} description={description} action={action} />;
}
