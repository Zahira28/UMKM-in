import { apiClient, envelope, parseResponse } from '@/src/lib/apiClient';
import { publicProfileSchema, toggleFollowSchema } from '../schemas/user.schema';

export async function getPublicProfile(username: string, signal?: AbortSignal) {
  const { data } = await apiClient.get(`/users/${encodeURIComponent(username)}`, { signal });
  return parseResponse(envelope(publicProfileSchema), data).data;
}

export async function toggleFollow(username: string) {
  const { data } = await apiClient.post(`/users/${encodeURIComponent(username)}/follow`);
  return parseResponse(envelope(toggleFollowSchema), data).data;
}
