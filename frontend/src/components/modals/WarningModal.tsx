'use client';

import React from 'react';
import { useApp } from '@/src/context/AppContext';
import { Modal } from '../shared/Modal';
import { Button } from '../shared/Button';

export default function WarningModal() {
  const { warningModalConfig, closeWarningModal } = useApp();

  return (
    <Modal
      open={!!warningModalConfig?.isOpen}
      onClose={closeWarningModal}
      role="alertdialog"
      size="sm"
      title="Buang perubahan?"
      description="Isian yang belum disimpan akan hilang."
    >
      <div className="flex flex-col gap-2 pt-2 md:flex-row-reverse">
        <Button
          variant="destructive"
          size="lg"
          className="w-full md:w-auto"
          onClick={() => {
            warningModalConfig?.onConfirm?.();
            closeWarningModal();
          }}
        >
          Buang perubahan
        </Button>
        <Button variant="secondary" size="lg" className="w-full md:w-auto" onClick={closeWarningModal}>
          Lanjutkan mengisi
        </Button>
      </div>
    </Modal>
  );
}
