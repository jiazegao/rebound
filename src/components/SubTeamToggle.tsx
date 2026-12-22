/**
 * The switch between sub-teams on the Team, Stats and Lineups pages: everyone together ("All Members"), or one
 * sub-team at a time. The three pages share the choice (src/lib/subTeam.ts). Only sub-teams with players are offered,
 * and with none there is nothing to switch.
 */
import { chooseSubTeam, useSubTeam } from '../lib/subTeam';

export function SubTeamToggle() {
  const { subTeams, subTeam } = useSubTeam();
  if (subTeams.length === 0) return null;
  return (
    <div className="row sub-teams" role="group" aria-label="Sub-team">
      <span className="small muted">Sub-team:</span>
      <button className="btn btn-small" aria-pressed={subTeam === null} onClick={() => chooseSubTeam(null)}>
        All Members
      </button>
      {subTeams.map((s) => (
        <button key={s} className="btn btn-small" aria-label={`Sub-team ${s}`} aria-pressed={subTeam === s} onClick={() => chooseSubTeam(s)}>
          {s}
        </button>
      ))}
    </div>
  );
}
