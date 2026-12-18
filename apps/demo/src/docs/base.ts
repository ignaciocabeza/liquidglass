export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const img = (name: string): string => `${base}images/${name}.jpg`;
