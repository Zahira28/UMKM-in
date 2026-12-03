import { z } from 'zod';

export const publicProfileSchema = z
  .object({
    id: z.string(),
    username: z.string(),
    full_name: z.string(),
    bio: z.string(),
    avatar_url: z.string(),
    city: z.string(),
    phone_number: z.string(),
    products_count: z.number(),
    followers_count: z.number(),
    following_count: z.number(),
    is_following: z.boolean(),
  })
  .transform((u) => ({
    id: u.id,
    username: u.username,
    fullName: u.full_name,
    bio: u.bio,
    avatarUrl: u.avatar_url || null,
    city: u.city,
    phoneNumber: u.phone_number,
    productsCount: u.products_count,
    followersCount: u.followers_count,
    followingCount: u.following_count,
    isFollowing: u.is_following,
  }));
export type PublicProfile = z.output<typeof publicProfileSchema>;

export const toggleFollowSchema = z.object({
  is_following: z.boolean(),
  followers_count: z.number(),
});
