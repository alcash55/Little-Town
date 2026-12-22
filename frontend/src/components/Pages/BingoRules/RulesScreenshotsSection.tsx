import { Box, Link, Typography } from '@mui/material';
import blastMine from '../../../assets/Images/blastfurnace.png';
import bankBlock from '../../../assets/Images/screenshotsBlock.png';
import bankAgility from '../../../assets/Images/screenshotsAgility.png';
import { RuleScreenshot } from './RuleScreenshot';
import type { RuleImage } from './ruleImage';

interface RulesSectionProps {
  onEnlarge: (image: RuleImage) => void;
}

const STACKING_METHODS = [
  'Dark Essence Blocks',
  'Blast Mine',
  'Clue Caskets',
  'Brimhaven Agility Arena tickets',
  'Lockboxes',
  'Keys',
];

export function RulesScreenshotsSection({ onEnlarge }: RulesSectionProps): React.JSX.Element {
  return (
    <section id="rule-screenshots">
      <Typography variant="h2">Start with a clean slate.</Typography>
      <Typography>Stacking methods are not allowed, including but not limited to:</Typography>
      <ul>
        {STACKING_METHODS.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <Typography>
        You must provide screenshots of your open bank, searching for the words "block" and
        "agility". If you have any of these items in your bank, you must end the event with the same
        quantity.
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <RuleScreenshot src={bankBlock} alt="Open bank searched for block" onEnlarge={onEnlarge} />
        <RuleScreenshot
          src={bankAgility}
          alt="Open bank searched for agility"
          onEnlarge={onEnlarge}
        />
      </Box>
      <Typography>
        Provide a screenshot of yourself at the Blast Mine to ensure no stacked ores for large XP
        drops.
      </Typography>
      <RuleScreenshot src={blastMine} alt="Blast Mine screenshot example" onEnlarge={onEnlarge} />
      <Link href="https://imgur.com/7PiSDtp" target="_blank" rel="noreferrer">
        Open the original Blast Mine example ↗
      </Link>
      <Typography sx={{ mt: 3 }}>
        You cannot stack KC or XP for a boss or skill before the event begins. This means no
        accumulating XP or KC for a 6-hour log and then logging out after the bingo starts.
      </Typography>
      <Typography>
        Please log out before the event starts to ensure fairness. If you don't, your XP and KC will
        be manually removed.
      </Typography>
    </section>
  );
}
