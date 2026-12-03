import type { ProductFilters } from '../schemas/product.schema';

export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (filters: ProductFilters) => [...productKeys.lists(), filters] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (id: string) => [...productKeys.details(), id] as const,
};

export const commentKeys = {
  all: ['comments'] as const,
  list: (productId: string) => [...commentKeys.all, productId] as const,
};

export const categoryKeys = {
  all: ['categories'] as const,
};
