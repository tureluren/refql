// @title RefQL: players with their team
// @description Select the fields you need, also from related tables. HinMil types the result from the schema: hover over readPlayers. Below, a field that was not selected is caught.
import RefQL from "refql";

// In your app the querier runs the SQL, e.g. with pg's pool.query.
// querier :: (String, [Any]) -> Promise Error [Any]
const querier = (query, values) => Promise.resolve ([]);

const { tables } = RefQL ({ querier });
const { Player, Team, League } = tables.public;

const readPlayers = Player ([
  "id",
  "firstName",
  Team (["name", League (["name"])])
]);

// leagueOf :: Number -> Promise Error String
const leagueOf = id =>
  readPlayers ({ id }).then (players => players[0].team.league.name);

// fullName :: Number -> Promise Error String
const fullName = id =>
  readPlayers ({ id }).then (players => players[0].firstName + " " + players[0].lastName);
// ✗ 'lastName' was not selected
