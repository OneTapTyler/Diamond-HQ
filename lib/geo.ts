import zipcodes from "zipcodes";

export function lookupZip(zip: string) {
  const clean = zip.trim().slice(0, 5);
  if (!/^\d{5}$/.test(clean)) return null;
  const z = zipcodes.lookup(clean);
  if (!z) return null;
  return { zip: clean, city: z.city, state: z.state, latitude: z.latitude, longitude: z.longitude };
}
