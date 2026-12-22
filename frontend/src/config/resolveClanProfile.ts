interface ClanProfile {
  name: string;
  loadingAnimation: string;
  showGangIcons: boolean;
  analytics: boolean;
  discordInviteUrl: string | null;
}

const profiles = {
  'little-town': {
    name: 'Little Town',
    loadingAnimation: 'little-town',
    showGangIcons: true,
    analytics: true,
    discordInviteUrl: 'https://discord.com/invite/NqzwU3TyUT',
  },
  'diamond-dogs': {
    name: 'The Diamond Dogs',
    loadingAnimation: 'clan',
    showGangIcons: false,
    analytics: false,
    discordInviteUrl: null,
  },
};

export function resolveClanProfile(id: string | undefined): ClanProfile {
  if (id === undefined || id === '' || id === 'little-town') return profiles['little-town'];
  if (id === 'diamond-dogs') return profiles['diamond-dogs'];
  throw new Error('VITE_CLAN_ID must be little-town or diamond-dogs');
}
