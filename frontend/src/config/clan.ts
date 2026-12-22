import { resolveClanProfile } from './resolveClanProfile';

export const clan = resolveClanProfile(import.meta.env.VITE_CLAN_ID);
