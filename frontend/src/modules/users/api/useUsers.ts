'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToken } from '@/src/lib/authToken';
import type { PublicProfile } from '../schemas/user.schema';
import { getPublicProfile, toggleFollow } from './users.api';

export const userKeys = {
  all: ['users'] as const,
  detail: (username: string) => [...userKeys.all, username.toLowerCase()] as const,
};

export function usePublicProfileQuery(username: string | null) {
  const token = useToken();
  return useQuery({
    // is_following bergantung pada pengguna yang login.
    queryKey: [...userKeys.detail(username ?? ''), { authed: !!token }],
    queryFn: ({ signal }) => getPublicProfile(username as string, signal),
    enabled: !!username,
  });
}

export function useToggleFollowMutation(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => toggleFollow(username),
    onSuccess: (result) => {
      queryClient.setQueriesData<PublicProfile>({ queryKey: userKeys.detail(username) }, (old) =>
        old ? { ...old, isFollowing: result.is_following, followersCount: result.followers_count } : old,
      );
    },
  });
}
