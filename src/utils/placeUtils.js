// Utility to check if a string is likely a Google Place ID (not perfect, but good enough for our case)
export function isGooglePlaceId(id) {
  // Google Place IDs are typically 27 characters, start with 'Ch', and are alphanumeric
  return typeof id === 'string' && id.length >= 25 && id.startsWith('Ch');
}
