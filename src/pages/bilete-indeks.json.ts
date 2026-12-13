/**
 * Index of «Biletgalleri» for the image picker in Keystatic (src/components/keystatic/BileteVeljar.tsx):
 * slug, name, alt text, credit and a small thumbnail per image. Not linked from the site and not in the
 * sitemap (only HTML pages are). The data is the same as the public pages show.
 */
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { getBiletgalleri } from '../lib/content';
import type { IndeksBilete } from '../components/keystatic/BileteVeljar';

export const GET: APIRoute = async () => {
  const bilete = await getBiletgalleri();
  const liste: IndeksBilete[] = await Promise.all(
    bilete.map(async (b) => ({
      slug: b.slug,
      namn: b.namn,
      fil: b.fil,
      alt: b.alt,
      foto: b.foto,
      bredde: b.image.width,
      hogde: b.image.height,
      miniatyr: (await getImage({ src: b.image, width: Math.min(320, b.image.width) })).src,
    })),
  );
  liste.sort((a, b) => a.namn.localeCompare(b.namn, 'nb'));
  return new Response(JSON.stringify(liste), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
