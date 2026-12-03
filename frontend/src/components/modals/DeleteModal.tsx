'use client';

import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/src/context/AppContext';
import { useDeleteProductMutation } from '@/src/modules/products';

export default function DeleteModal() {
  const { deleteModalProduct, closeDeleteModal } = useApp();
  const deleteMutation = useDeleteProductMutation();

  if (!deleteModalProduct) return null;

  const handleClose = () => {
    if (!deleteMutation.isPending) closeDeleteModal();
  };

  const handleDelete = () => {
    deleteMutation.mutate(deleteModalProduct.id, {
      onSuccess: () => {
        toast.success('Produk dihapus');
        closeDeleteModal();
      },
      onError: (error) => toast.error(error.message, { action: { label: 'Coba lagi', onClick: handleDelete } }),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={handleClose} />

      <div
        role="alertdialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl z-10 text-center space-y-6 animate-in zoom-in-95 duration-200"
      >
        <div className="flex justify-start items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-9 h-9" />
          </div>
          <h3 id="delete-title" className="text-2xl font-extrabold text-gray-900 tracking-tight text-left">
            Hapus produk {deleteModalProduct.title}?
          </h3>
        </div>

        <p id="delete-desc" className="text-sm text-gray-600 text-left leading-relaxed">
          Produk ini akan hilang dari feed beserta suka dan komentarnya, dan tidak bisa dikembalikan.
        </p>

        <div className="flex items-center gap-4 pt-2">
          <button
            onClick={handleClose}
            disabled={deleteMutation.isPending}
            className="flex-1 py-3.5 px-5 border border-gray-200 rounded-2xl font-bold text-gray-800 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="flex-1 py-3.5 px-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {deleteMutation.isPending ? 'Menghapus…' : 'Hapus produk'}
          </button>
        </div>
      </div>
    </div>
  );
}
