import { z } from 'zod';
import { apiClient, envelope, pagedEnvelope, parseResponse } from '@/src/lib/apiClient';
import {
  categorySchema,
  commentSchema,
  productCreatedSchema,
  productSchema,
  toggleLikeSchema,
  uploadSchema,
  whatsAppOrderSchema,
  type ProductFilters,
  type ProductInput,
} from '../schemas/product.schema';

export async function getProducts(filters: ProductFilters, page: number, signal?: AbortSignal) {
  const { data } = await apiClient.get('/products', {
    signal,
    params: {
      page,
      limit: filters.limit ?? 10,
      search: filters.search || undefined,
      category: filters.category || undefined,
      sort: filters.sort || undefined,
      user_id: filters.userId || undefined,
      latitude: filters.latitude,
      longitude: filters.longitude,
    },
  });
  const parsed = parseResponse(pagedEnvelope(productSchema), data);
  return { items: parsed.data, meta: parsed.meta };
}

export async function getProduct(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get(`/products/${id}`, { signal });
  return parseResponse(envelope(productSchema), data).data;
}

export async function getCategories(signal?: AbortSignal) {
  const { data } = await apiClient.get('/categories', { signal });
  return parseResponse(envelope(z.array(categorySchema)), data).data;
}

function toProductBody(input: ProductInput) {
  return {
    category_id: input.categoryId,
    name: input.name,
    description: input.description,
    price: input.price,
    unit: input.unit,
    raw_image_url: input.rawImageUrl,
    studio_image_url: input.studioImageUrl,
  };
}

export async function createProduct(input: ProductInput) {
  const { data } = await apiClient.post('/products', toProductBody(input));
  return parseResponse(envelope(productCreatedSchema), data).data;
}

export async function updateProduct(id: string, input: ProductInput) {
  const { data } = await apiClient.put(`/products/${id}`, toProductBody(input));
  return parseResponse(envelope(productSchema), data).data;
}

export async function deleteProduct(id: string) {
  await apiClient.delete(`/products/${id}`);
}

export async function toggleLike(id: string) {
  const { data } = await apiClient.post(`/products/${id}/like`);
  return parseResponse(envelope(toggleLikeSchema), data).data;
}

export async function getComments(productId: string, signal?: AbortSignal) {
  const { data } = await apiClient.get(`/products/${productId}/comments`, { signal });
  return parseResponse(envelope(z.array(commentSchema).nullable()), data).data ?? [];
}

export async function createComment(productId: string, content: string, parentId?: number) {
  await apiClient.post(`/products/${productId}/comments`, {
    content,
    parent_id: parentId ?? null,
  });
}

export async function getWhatsAppOrder(productId: string) {
  const { data } = await apiClient.get(`/products/${productId}/whatsapp-order`);
  return parseResponse(envelope(whatsAppOrderSchema), data).data;
}

export async function uploadImage(file: File) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post('/upload', form, { timeout: 60_000 });
  return parseResponse(envelope(uploadSchema), data).data.url;
}
