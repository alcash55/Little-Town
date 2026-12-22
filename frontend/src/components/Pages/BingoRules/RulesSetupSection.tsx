import { Link, Typography } from '@mui/material';
import clanEvents from '../../../assets/Images/clanEventsSettings.png';
import untradeableLoot from '../../../assets/Images/untradeableLootNotifications.png';
import lootDrops from '../../../assets/Images/lootDropNotifications.png';
import { RuleScreenshot } from './RuleScreenshot';
import type { RuleImage } from './ruleImage';

interface RulesSectionProps {
  onEnlarge: (image: RuleImage) => void;
}

export function RulesSetupSection({ onEnlarge }: RulesSectionProps): React.JSX.Element {
  return (
    <section id="rule-setup">
      <Typography variant="h2">Set up RuneLite before the event.</Typography>
      <Typography>
        The event password will be shared at the start. Use this password in the{' '}
        <Link
          href="https://runelite.net/plugin-hub/show/elysiumevents-plugin"
          target="_blank"
          rel="noreferrer"
        >
          Clan Events plugin in RuneLite
        </Link>
        .
      </Typography>
      <RuleScreenshot src={clanEvents} alt="Clan Events plugin settings" onEnlarge={onEnlarge} />
      <Typography>
        Make sure these settings are checked to ensure drops show up in the chat for screenshots.
      </Typography>
      <RuleScreenshot
        src={untradeableLoot}
        alt="Untradeable loot notifications setting"
        onEnlarge={onEnlarge}
      />
      <RuleScreenshot src={lootDrops} alt="Loot drop notifications setting" onEnlarge={onEnlarge} />
    </section>
  );
}
