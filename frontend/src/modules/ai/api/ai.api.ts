import { apiClient, envelope, parseResponse } from '@/src/lib/apiClient';
import { copywritingSchema, studioPhotoSchema, type StudioTheme } from '../schemas/ai.schema';

export type CopywritingInput = {
  name: string;
  category: string;
  price: number;
  description: string;
};

export async function generateCopywriting(input: CopywritingInput) {
  const { data } = await apiClient.post('/ai/generate-copywriting', input, { timeout: 60_000 });
  return parseResponse(envelope(copywritingSchema), data).data;
}

export async function generateStudioPhoto(input: { file: File; theme: StudioTheme }) {
  const form = new FormData();
  form.append('file', input.file);
  form.append('theme', input.theme);
  // Model penghapus latar bisa butuh waktu saat pertama kali dipanggil.
  const { data } = await apiClient.post('/ai/studio-inpainting', form, { timeout: 120_000 });
  return parseResponse(envelope(studioPhotoSchema), data).data;
}
