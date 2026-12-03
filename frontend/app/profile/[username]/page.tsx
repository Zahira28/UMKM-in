'use client';

import { use } from 'react';
import { ProfileView } from '@/src/modules/users';

export default function UserProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  return <ProfileView username={decodeURIComponent(username)} />;
}
