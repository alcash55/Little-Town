import { Box, Typography } from '@mui/material';
import { RulesScreenshotsSection } from './RulesScreenshotsSection';
import { RulesSetupSection } from './RulesSetupSection';
import type { RuleImage } from './ruleImage';

interface RulesArticleProps {
  onEnlarge: (image: RuleImage) => void;
}

export function RulesArticle({ onEnlarge }: RulesArticleProps): React.JSX.Element {
  return (
    <Box
      component="article"
      sx={{
        maxWidth: 850,
        minWidth: 0,
        '& section': {
          mb: 5,
          pb: 4,
          borderBottom: 1,
          borderColor: 'divider',
          scrollMarginTop: 24,
        },
        '& h2': { mb: 2 },
        '& ul': { color: 'text.secondary', lineHeight: 1.9 },
        '& p': { color: 'text.secondary', mb: 2 },
      }}
    >
      <section id="rule-objective">
        <Typography variant="h2">Complete the board together.</Typography>
        <Typography>
          The aim is for your team to complete as much of the board as possible within the allotted
          time.
        </Typography>
      </section>
      <RulesSetupSection onEnlarge={onEnlarge} />
      <RulesScreenshotsSection onEnlarge={onEnlarge} />
      <section id="rule-ties">
        <Typography variant="h2">Know how a tie is settled.</Typography>
        <Typography>
          In the event of a tie, the admins will use the predetermined tie breaker communicated at
          the start of the bingo.
        </Typography>
      </section>
    </Box>
  );
}
