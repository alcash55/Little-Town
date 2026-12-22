import type { TeamXpHistory } from './useBingoScores';

// Fixed-order categorical palette (dataviz skill's validated default, dark
// steps — this app's dark surfaces are effectively the same #1a1a1a/#0d0d0d
// pair the palette was validated against). Assigned by index in a stable
// order, never re-cycled when a team drops out of view.
const CATEGORICAL_SERIES_COLORS = [
  '#3987e5', // blue
  '#199e70', // aqua
  '#c98500', // yellow
  '#008300', // green
  '#9085e9', // violet
  '#e66767', // red
  '#d55181', // magenta
  '#d95926', // orange
];

/**
 * Merge every team's series onto one shared, sorted set of dates so each
 * line's `data` array lines up index-for-index with the x-axis (MUI
 * x-charts' 'point' scale plots by position, not by value). Teams don't
 * necessarily share identical snapshot dates (e.g. a team added mid-bingo
 * has a shorter history), so a missing date becomes `null` (a gap in that
 * team's line) rather than misaligning every point after it.
 */
export interface ScoreSeries {
  id: string;
  label: string;
  data: Array<number | null>;
  color: string;
  curve: 'natural';
  showMark: boolean;
  connectNulls: boolean;
}

export interface ScoresChart {
  dates: Date[];
  series: ScoreSeries[];
}

export function buildScoresChart(teams: TeamXpHistory[]): ScoresChart {
  const dateSet = new Set<string>();
  for (const team of teams) {
    for (const point of team.series) dateSet.add(point.date);
  }
  const sortedDates = Array.from(dateSet).sort();
  const dates = sortedDates.map((iso) => new Date(iso));

  const series = teams.map((team, index): ScoreSeries => {
    const byDate = new Map(team.series.map((point) => [point.date, point.totalXpGained]));
    return {
      id: team.teamId,
      label: team.teamName,
      data: sortedDates.map((iso) => byDate.get(iso) ?? null),
      color: CATEGORICAL_SERIES_COLORS[index % CATEGORICAL_SERIES_COLORS.length],
      curve: 'natural',
      showMark: true,
      connectNulls: true,
    };
  });

  return { dates, series };
}

export interface TeamRanking {
  id: string;
  name: string;
  xp: number;
}

/** Teams ordered by their most recent total XP gained, highest first. */
export function rankTeams(teams: TeamXpHistory[]): TeamRanking[] {
  return teams
    .map((team) => ({
      id: team.teamId,
      name: team.teamName,
      xp: [...team.series].sort((a, b) => b.date.localeCompare(a.date))[0]?.totalXpGained ?? 0,
    }))
    .sort((a, b) => b.xp - a.xp);
}
