import type { Category } from './types';

const DISH_IMAGE: Record<string, string> = {
  // Sarapan
  'nasi-uduk-betawi': '/images/gulai-ayam.jpg',
  'bubur-ayam-cianjur': '/images/rawon.jpg',
  'lontong-sayur-padang': '/images/gulai-ayam.jpg',
  // Makan Siang
  'rendang-sapi-minang': '/images/rendang.jpg',
  'gulai-ayam-padang': '/images/gulai-ayam.jpg',
  'rawon-surabaya': '/images/rawon.jpg',
  'ayam-bakar-taliwang': '/images/sate.jpg',
  'papeda-ikan-kuah-kuning': '/images/gulai-ayam.jpg',
  'soto-betawi-kuah-susu': '/images/rawon.jpg',
  // Makan Malam
  'sate-maranggi-purwakarta': '/images/sate.jpg',
  'bebek-madura-hitam': '/images/rendang.jpg',
  'gurame-pesmol-sunda': '/images/gulai-ayam.jpg',
  'iga-bakar-sambal-matah': '/images/sate.jpg',
  'nasi-goreng-kecombrang': '/images/rendang.jpg',
  // Minuman
  'es-teler-istimewa': '/images/es-pisang-ijo.jpg',
  'es-pisang-ijo-makassar': '/images/es-pisang-ijo.jpg',
  'wedang-uwuh-kraton': '/images/rawon.jpg',
  'teh-tarik-rempah': '/images/gulai-ayam.jpg',
  'es-dawet-ayu': '/images/es-pisang-ijo.jpg',
  'kopi-tubruk-gula-aren': '/images/rawon.jpg',
};

const CATEGORY_FALLBACK: Record<Category, string> = {
  sarapan: '/images/gulai-ayam.jpg',
  makan_siang: '/images/rendang.jpg',
  makan_malam: '/images/sate.jpg',
  minuman: '/images/es-pisang-ijo.jpg',
};

export function getDishImage(slug: string, category: Category): string {
  return DISH_IMAGE[slug] ?? CATEGORY_FALLBACK[category];
}
