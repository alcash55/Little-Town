import { useState } from 'react';
import { Box } from '@mui/material';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { RuleLightbox } from './RuleLightbox';
import { RulesArticle } from './RulesArticle';
import { RulesHeader } from './RulesHeader';
import { RulesNav } from './RulesNav';
import type { RuleImage } from './ruleImage';

export function BingoRules(): React.JSX.Element {
  const [image, setImage] = useState<RuleImage | null>(null);
  return (
    <PageLayout maxWidth={1100}>
      <RulesHeader />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '190px minmax(0, 1fr)' },
          gap: 4,
          alignItems: 'start',
        }}
      >
        <RulesNav />
        <RulesArticle onEnlarge={setImage} />
      </Box>
      <RuleLightbox image={image} onClose={() => setImage(null)} />
    </PageLayout>
  );
}
export default BingoRules;
