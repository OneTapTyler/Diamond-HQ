declare module "zipcodes" {
  const z: { lookup(zip: string): { zip: string; latitude: number; longitude: number; city: string; state: string } | undefined };
  export default z;
}
