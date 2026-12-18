// The photos the docs use (backdrops and demo pictures): free under the Unsplash License,
// credited on the Getting started page.
const ref = '?utm_source=liquidglass&utm_medium=referral';

export interface Photo {
  /** Its file in public/images. */
  file: string;
  title: string;
  page: string;
  author: string;
  profile: string;
}
export const UNSPLASH = `https://unsplash.com/${ref}`;
export const PHOTOS: Photo[] = [
  {
    file: 'beach.jpg',
    title: 'Seashore during golden hour',
    page: `https://unsplash.com/photos/seashore-during-golden-hour-KMn4VEeEPR8${ref}`,
    author: 'Sean Oulashin',
    profile: `https://unsplash.com/@oulashin${ref}`,
  },
  {
    file: 'hills.jpg',
    title: 'Green hills with forest under a cloudy sky',
    page: `https://unsplash.com/photos/green-hills-with-forest-under-cloudy-sky-during-daytime--SO3JtE3gZo${ref}`,
    author: 'Claudio Testa',
    profile: `https://unsplash.com/@claudiotesta${ref}`,
  },
  {
    file: 'dusk.jpg',
    title: 'Hills and mountains at sunset',
    page: `https://unsplash.com/photos/hills-and-mountains-at-sunset-with-orange-sky-XUGJ1pIIaIo${ref}`,
    author: 'Philipp Hubert',
    profile: `https://unsplash.com/@philipphubert${ref}`,
  },
  {
    file: 'night.jpg',
    title: 'Snow mountain under stars',
    page: `https://unsplash.com/photos/snow-mountain-under-stars-phIFdC6lA4E${ref}`,
    author: 'Benjamin Voros',
    profile: `https://unsplash.com/@vorosbenisop${ref}`,
  },
];

/** The page backdrop for each theme. */
export const BACKDROPS: Record<string, string> = { sky: 'beach.jpg', dusk: 'dusk.jpg', mint: 'hills.jpg', night: 'night.jpg' };

