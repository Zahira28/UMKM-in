'use client';

import React from 'react';
import { toast } from 'sonner';
import { useApp } from '@/src/context/AppContext';
import { useDeleteProductMutation } from '@/src/modules/products';
import { Modal } from '../shared/Modal';
import { Button } from '../shared/Button';

export default function DeleteModal() {
  const { deleteModalProduct, closeDeleteModal } = useApp();
  const deleteMutation = useDeleteProductMutation();

  const handleDelete = () => {
    if (!deleteModalProduct) return;
    deleteMutation.mutate(deleteModalProduct.id, {
      onSuccess: () => {
        toast.success('Produk dihapus');
        closeDeleteModal();
      },
      onError: (error) => toast.error(error.message, { action: { label: 'Coba lagi', onClick: handleDelete } }),
    });
  };

  return (
    <Modal
      open={!!deleteModalProduct}
      onClose={closeDeleteModal}
      role="alertdialog"
      size="sm"
      busy={deleteMutation.isPending}
      title={`Hapus produk ${deleteModalProduct?.title ?? ''}?`}
      description="Produk ini akan hilang dari feed beserta suka dan komentarnya, dan tidak bisa dikembalikan."
    >
      {/* Ponsel: aksi utama di atas, batal di bawahnya. Tablet ke atas: berdampingan. */}
      <div className="flex flex-col gap-2 pt-2 md:flex-row-reverse">
        <Button variant="destructive" size="lg" className="w-full md:w-auto" pending={deleteMutation.isPending} onClick={handleDelete}>
          {deleteMutation.isPending ? 'Menghapus…' : 'Hapus produk'}
        </Button>
        <Button variant="secondary" size="lg" className="w-full md:w-auto" disabled={deleteMutation.isPending} onClick={closeDeleteModal}>
          Batal
        </Button>
      </div>
    </Modal>
  );
}
