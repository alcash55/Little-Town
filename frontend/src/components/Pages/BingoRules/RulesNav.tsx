import { Box, Link } from '@mui/material';

const sections = [
  ['objective', 'Objective'],
  ['setup', 'RuneLite setup'],
  ['screenshots', 'Screenshots & fairness'],
  ['ties', 'Tie breakers'],
];

export function RulesNav(): React.JSX.Element {
  return (
    <Box
      component="nav"
      aria-label="Rule sections"
      sx={{
        position: { md: 'sticky' },
        top: 24,
        display: 'flex',
        flexDirection: { xs: 'row', md: 'column' },
        overflowX: 'auto',
        gap: 1,
      }}
    >
      {sections.map(([id, label], i) => (
        <Link
          href={`#rule-${id}`}
          key={id}
          underline="hover"
          sx={{ py: 1, color: 'text.secondary', whiteSpace: 'nowrap', fontSize: 12 }}
        >
          {String(i + 1).padStart(2, '0')} / {label}
        </Link>
      ))}
    </Box>
  );
}
