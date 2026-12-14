// @title RefQL: one team, by id
// @description Team.one reads a single row, or null. The parameters of the query are typed by the filters you add, and the null case must be handled.
import RefQL from "refql";

// querier :: (String, [Any]) -> Promise Error [Any]
const querier = (query, values) => Promise.resolve ([]);

const { tables } = RefQL ({ querier });
const { Team, League, Player } = tables.public;
const { id } = Team.props;

const readTeam = Team.one ([
  "id",
  "name",
  League (["name"]),
  Player (["firstName", "lastName"]),
  id.eq (p => p.teamId)
]);

// squadSize :: Number -> Promise Error Number
const squadSize = teamId =>
  readTeam ({ teamId }).then (team => team === null ? 0 : team.players.length);

// teamName :: Number -> Promise Error String
const teamName = teamId =>
  readTeam ({ teamId }).then (team => team.name);
// ✗ team can be null

const wrongParams = readTeam ({ id: 1 });
// ✗ the filter needs teamId
