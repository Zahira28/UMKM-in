export interface AICaptionInput {
  name: string;
  category: 'Makanan' | 'Minuman' | 'Pakaian' | 'Kriya' | 'Jasa';
  price: number;
  description: string;
}

export interface AICaptionPreviewData {
  description: string;
  hashtags: string[];
}

function normalizeSellerDescription(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function toHashtagToken(text: string): string {
  return text
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

/**
 * Menghasilkan pratinjau deskripsi & hashtag berbasis input produk (name, category, price, description)
 * tanpa menimpa teks asli penjual secara langsung.
 */
export function generateImprovedCaptionPreview(
  input: AICaptionInput,
  variantIndex = 0
): AICaptionPreviewData {
  const productName = input.name.trim() || 'Produk Lokal';
  const normalizedDesc = normalizeSellerDescription(input.description);

  const variantsByCategory: Record<AICaptionInput['category'], string[]> = {
    Makanan: [
      `${productName} — ${normalizedDesc} Cocok untuk camilan santai maupun sajian bersama keluarga.`,
      `Nikmati kelezatan ${productName}. ${normalizedDesc} Siap menemani momen santai Anda.`,
      `${productName} pilihan tepat untuk pecinta kuliner lokal. ${normalizedDesc}`,
    ],
    Minuman: [
      `${productName} — ${normalizedDesc} Segar dinikmati kapan saja untuk menemani aktivitas Anda.`,
      `Rasakan kesegaran ${productName}. ${normalizedDesc} Pas dinikmati saat santai maupun bekerja.`,
      `${productName} dengan cita rasa khas. ${normalizedDesc}`,
    ],
    Pakaian: [
      `${productName} — ${normalizedDesc} Nyaman dikenakan untuk aktivitas sehari-hari maupun acara spesial.`,
      `Tampil lebih percaya diri dengan ${productName}. ${normalizedDesc}`,
      `${productName} karya lokal yang rapi dan nyaman dipakai. ${normalizedDesc}`,
    ],
    Kriya: [
      `${productName} — ${normalizedDesc} Cocok untuk mempercantik ruangan maupun dijadikan bingkisan istimewa.`,
      `Sentuhan estetik dari ${productName}. ${normalizedDesc}`,
      `${productName} buatan perajin lokal dengan detail rapi. ${normalizedDesc}`,
    ],
    Jasa: [
      `Layanan ${productName} — ${normalizedDesc} Dikerjakan dengan teliti untuk membantu kebutuhan Anda.`,
      `Percayakan kebutuhan Anda pada ${productName}. ${normalizedDesc}`,
      `${productName} siap membantu dengan pelayanan ramah dan rapi. ${normalizedDesc}`,
    ],
  };

  const candidates = variantsByCategory[input.category] || [
    `${productName} — ${normalizedDesc}`,
  ];
  const chosenDescription = candidates[variantIndex % candidates.length];

  const nameToken = toHashtagToken(productName);
  const categoryLower = input.category.toLowerCase();
  const baseHashtags = [
    nameToken ? `#${nameToken}` : `#${categoryLower}lokal`,
    `#${categoryLower}lokal`,
    '#umkmjuara',
    '#produklokal',
  ];

  // Deduplicate while preserving order
  const hashtags = Array.from(new Set(baseHashtags)).slice(0, 4);

  return {
    description: chosenDescription,
    hashtags,
  };
}
