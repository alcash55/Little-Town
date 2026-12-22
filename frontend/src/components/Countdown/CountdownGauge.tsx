import { Gauge, gaugeClasses } from '@mui/x-charts/Gauge';
import { appColors } from '../../layout/Theme/appColors';
import '@fontsource/pacifico';

export type CountdownUnit = 'd' | 'h' | 'm' | 's';

const UNIT_LABELS: Record<CountdownUnit, string> = {
  d: 'days',
  h: 'hours',
  m: 'minutes',
  s: 'seconds',
};

interface CountdownGaugeProps {
  value: number;
  unit: CountdownUnit;
  max: number;
}

export function CountdownGauge({ value, unit, max }: CountdownGaugeProps): React.JSX.Element {
  return (
    <Gauge
      width={80}
      height={80}
      value={value}
      valueMin={0}
      valueMax={max}
      innerRadius="70%"
      outerRadius="100%"
      cornerRadius="50%"
      text={() => `${value}${unit}`}
      aria-label={`${value} ${UNIT_LABELS[unit]} remaining`}
      sx={{
        [`& .${gaugeClasses.referenceArc}`]: {
          fill: 'rgba(255,255,255,0.12)',
        },
        [`& .${gaugeClasses.valueArc}`]: {
          fill: appColors.accent,
        },
        [`& .${gaugeClasses.valueText}`]: {
          fontFamily: "'pacifico', cursive",
          fontSize: 14,
          fill: '#ffffff',
        },
      }}
    />
  );
}
