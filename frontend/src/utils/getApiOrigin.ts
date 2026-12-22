const LOCAL_BACKEND_ORIGIN = 'http://localhost:8081';

/**
 * Backend origin. `.env.example` ships `VITE_BASEURL=` (empty), so an empty
 * value must fall back to the local backend the same way an unset one does;
 * `??` would keep the empty string and break every URL.
 */
export function getApiOrigin(): string {
  const configured: string | undefined = import.meta.env.VITE_BASEURL;
  return configured === undefined || configured === '' ? LOCAL_BACKEND_ORIGIN : configured;
}
