'use client';

import { useId } from 'react';
import type { StudioSettings } from '@/src/modules/ai';

type SliderRowProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
};

function SliderRow({ label, value, min, max, step, disabled, onChange }: SliderRowProps) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[13px] text-ink">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line accent-brand disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}

interface StudioPhotoEditorControlsProps {
  settings: StudioSettings;
  isEdited: boolean;
  disabled?: boolean;
  error?: string | null;
  onChange: (next: StudioSettings) => void;
  onReset: () => void;
}

export default function StudioPhotoEditorControls({
  settings,
  isEdited,
  disabled = false,
  error,
  onChange,
  onReset,
}: StudioPhotoEditorControlsProps) {
  const shadowCheckboxId = useId();
  const { product, shadow } = settings;
  const canvasWidth = settings.canvas.width || 1024;
  const canvasHeight = settings.canvas.height || 1024;

  const updateProduct = <K extends keyof StudioSettings['product']>(key: K, value: StudioSettings['product'][K]) => {
    onChange({
      ...settings,
      product: { ...product, [key]: value },
    });
  };

  const updateShadow = <K extends keyof StudioSettings['shadow']>(key: K, value: StudioSettings['shadow'][K]) => {
    onChange({
      ...settings,
      shadow: { ...shadow, [key]: value },
    });
  };

  return (
    <div className="content-enter rounded-xl border border-line bg-white p-4">
      {error && (
        <p role="alert" className="mb-3 text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="max-h-[380px] space-y-5 overflow-y-auto pr-1">
        {/* Produk */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-ink">Produk</h3>
            {isEdited && (
              <button
                type="button"
                onClick={onReset}
                disabled={disabled}
                className="text-xs font-medium text-muted underline-offset-2 hover:text-ink hover:underline disabled:opacity-50"
              >
                Reset
              </button>
            )}
          </div>
          <SliderRow
            label="Rotasi"
            value={product.rotation}
            min={-180}
            max={180}
            step={1}
            disabled={disabled}
            onChange={(v) => updateProduct('rotation', v)}
          />
          <SliderRow
            label="Skala"
            value={product.scale}
            min={0.1}
            max={2}
            step={0.01}
            disabled={disabled}
            onChange={(v) => updateProduct('scale', v)}
          />
          <SliderRow
            label="Posisi X"
            value={product.x}
            min={0}
            max={canvasWidth}
            step={1}
            disabled={disabled}
            onChange={(v) => updateProduct('x', v)}
          />
          <SliderRow
            label="Posisi Y"
            value={product.y}
            min={0}
            max={canvasHeight}
            step={1}
            disabled={disabled}
            onChange={(v) => updateProduct('y', v)}
          />
        </div>

        {/* Warna */}
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="text-[14px] font-semibold text-ink">Warna</h3>
          <SliderRow
            label="Brightness"
            value={product.brightness}
            min={0.3}
            max={2}
            step={0.01}
            disabled={disabled}
            onChange={(v) => updateProduct('brightness', v)}
          />
          <SliderRow
            label="Contrast"
            value={product.contrast}
            min={0.3}
            max={2}
            step={0.01}
            disabled={disabled}
            onChange={(v) => updateProduct('contrast', v)}
          />
          <SliderRow
            label="Saturation"
            value={product.saturation}
            min={0}
            max={2}
            step={0.01}
            disabled={disabled}
            onChange={(v) => updateProduct('saturation', v)}
          />
        </div>

        {/* Bayangan */}
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="text-[14px] font-semibold text-ink">Bayangan</h3>
          <SliderRow
            label="Opacity"
            value={shadow.opacity}
            min={0}
            max={1}
            step={0.01}
            disabled={disabled || !shadow.enabled}
            onChange={(v) => updateShadow('opacity', v)}
          />
          <SliderRow
            label="Blur"
            value={shadow.blur}
            min={0}
            max={80}
            step={1}
            disabled={disabled || !shadow.enabled}
            onChange={(v) => updateShadow('blur', v)}
          />
          <SliderRow
            label="Offset X"
            value={shadow.offset_x}
            min={-150}
            max={150}
            step={1}
            disabled={disabled || !shadow.enabled}
            onChange={(v) => updateShadow('offset_x', v)}
          />
          <SliderRow
            label="Offset Y"
            value={shadow.offset_y}
            min={-150}
            max={150}
            step={1}
            disabled={disabled || !shadow.enabled}
            onChange={(v) => updateShadow('offset_y', v)}
          />
          <SliderRow
            label="Lebar"
            value={shadow.scale_x}
            min={0.1}
            max={2}
            step={0.01}
            disabled={disabled || !shadow.enabled}
            onChange={(v) => updateShadow('scale_x', v)}
          />
          <SliderRow
            label="Tinggi"
            value={shadow.scale_y}
            min={0.01}
            max={0.6}
            step={0.01}
            disabled={disabled || !shadow.enabled}
            onChange={(v) => updateShadow('scale_y', v)}
          />
          <label htmlFor={shadowCheckboxId} className="flex items-center gap-2 pt-1 text-[13px] text-ink">
            <input
              id={shadowCheckboxId}
              type="checkbox"
              checked={shadow.enabled}
              disabled={disabled}
              onChange={(e) => updateShadow('enabled', e.target.checked)}
              className="size-4 rounded border-line accent-brand disabled:cursor-not-allowed disabled:opacity-50"
            />
            Aktifkan bayangan
          </label>
        </div>
      </div>
    </div>
  );
}
