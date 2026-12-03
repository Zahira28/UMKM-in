'use client';

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { useToken } from '@/src/lib/authToken';
import type { Product, ProductFilters, ProductInput } from '../schemas/product.schema';
import {
  createComment,
  createProduct,
  deleteProduct,
  getCategories,
  getComments,
  getProduct,
  getProducts,
  getWhatsAppOrder,
  toggleLike,
  updateProduct,
  uploadImage,
} from './products.api';
import { categoryKeys, commentKeys, productKeys } from './products.keys';

type ProductPage = Awaited<ReturnType<typeof getProducts>>;

/** Feed produk berhalaman. Token ikut di key karena is_liked bergantung pada pengguna. */
export function useProductsInfiniteQuery(filters: ProductFilters, options?: { enabled?: boolean }) {
  const token = useToken();
  return useInfiniteQuery({
    queryKey: [...productKeys.list(filters), { authed: !!token }],
    queryFn: ({ pageParam, signal }) => getProducts(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.total_pages ? last.meta.page + 1 : undefined),
    enabled: options?.enabled ?? true,
  });
}

export function useProductQuery(id: string | null) {
  const token = useToken();
  return useQuery({
    queryKey: [...productKeys.detail(id ?? ''), { authed: !!token }],
    queryFn: ({ signal }) => getProduct(id as string, signal),
    enabled: !!id,
  });
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: Infinity,
  });
}

/** Ubah satu produk di semua cache (feed berhalaman maupun detail) tanpa refetch. */
function patchProduct(queryClient: QueryClient, id: string, update: (p: Product) => Product) {
  queryClient.setQueriesData<InfiniteData<ProductPage> | Product>({ queryKey: productKeys.all }, (old) => {
    if (!old) return old;
    if ('pages' in old) {
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.map((p) => (p.id === id ? update(p) : p)),
        })),
      };
    }
    return old.id === id ? update(old) : old;
  });
}

export function useToggleLikeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (product: Product) => toggleLike(product.id),
    onMutate: async (product) => {
      await queryClient.cancelQueries({ queryKey: productKeys.all });
      const snapshot = queryClient.getQueriesData({ queryKey: productKeys.all });
      patchProduct(queryClient, product.id, (p) => ({
        ...p,
        isLiked: !p.isLiked,
        likesCount: p.likesCount + (p.isLiked ? -1 : 1),
      }));
      return { snapshot };
    },
    onError: (_error, _product, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSuccess: (result, product) => {
      patchProduct(queryClient, product.id, (p) => ({
        ...p,
        isLiked: result.is_liked,
        likesCount: result.likes_count,
      }));
    },
  });
}

export function useCommentsQuery(productId: string | null) {
  return useQuery({
    queryKey: commentKeys.list(productId ?? ''),
    queryFn: ({ signal }) => getComments(productId as string, signal),
    enabled: !!productId,
  });
}

export function useCreateCommentMutation(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ content, parentId }: { content: string; parentId?: number }) =>
      createComment(productId, content, parentId),
    onSuccess: () => {
      patchProduct(queryClient, productId, (p) => ({ ...p, commentsCount: p.commentsCount + 1 }));
      return queryClient.invalidateQueries({ queryKey: commentKeys.list(productId) });
    },
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => createProduct(input),
    // Jumlah produk di profil toko juga berubah.
    onSuccess: () =>
      Promise.all([queryClient.invalidateQueries({ queryKey: productKeys.all }), queryClient.invalidateQueries({ queryKey: ['users'] })]),
  });
}

export function useUpdateProductMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => updateProduct(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productKeys.all }),
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: productKeys.detail(id) });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ['users'] }),
      ]);
    },
  });
}

export function useUploadImageMutation() {
  return useMutation({ mutationFn: (file: File) => uploadImage(file) });
}

/**
 * Buka tab WhatsApp dengan pesan pesanan dari backend. Tab dibuka lebih dulu secara sinkron
 * agar tidak diblokir popup blocker, lalu diarahkan setelah link siap.
 */
export function useWhatsAppOrderMutation() {
  return useMutation({
    mutationFn: async (productId: string) => {
      const tab = window.open('about:blank', '_blank');
      try {
        const order = await getWhatsAppOrder(productId);
        if (tab) tab.location.href = order.whatsapp_url;
        else window.location.href = order.whatsapp_url;
        return order;
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
}
