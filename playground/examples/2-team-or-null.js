// @title RefQL: one team, or null
// @description Team.one reads a single row, or null when there is none. HinMil makes you handle the null.
import RefQL from "refql";

// querier :: (String, [Any]) -> Promise Error [Any]
const querier = (query, values) => Promise.resolve ([]);

const { tables } = RefQL ({ querier });
const { Team, League, Player } = tables.public;
const { id } = Team.props;

const readTeam = Team.one ([
  "name",
  League (["name"]),
  Player (["lastName"]),
  id.eq (p => p.teamId)
]);

// teamHeader :: Number -> Promise Error String
const teamHeader = teamId =>
  readTeam ({ teamId }).then (team =>
    team === null
      ? "Unknown team"
      : team.name + " (" + team.league.name + "): " + team.players.map (player => player.lastName).join (", "));

// teamName :: Number -> Promise Error String
const teamName = teamId =>
  readTeam ({ teamId }).then (team => team.name);
// ✗ team can be null
