// @title RefQL: a team's squad
// @description Select the fields you need, also from related tables, and filter with a parameter. HinMil types the rows and the parameters from the schema: hover over readSquad.
import RefQL from "refql";

// In your app, the querier runs the SQL, for example with pg:
//   (query, values) => pool.query (query, values).then (result => result.rows)
// querier :: (String, [Any]) -> Promise Error [Any]
const querier = (query, values) => Promise.resolve ([]);

const { tables } = RefQL ({ querier });
const { Player, Position } = tables.public;
const { teamId } = Player.props;

const readSquad = Player ([
  "firstName",
  "lastName",
  Position (["name"]),
  teamId.eq (p => p.teamId)
]);

// squadList :: Number -> Promise Error [String]
const squadList = teamId =>
  readSquad ({ teamId }).then (players =>
    players.map (player => player.lastName + ", " + player.firstName + " (" + player.position.name + ")"));

// birthdays :: Number -> Promise Error [Date]
const birthdays = teamId =>
  readSquad ({ teamId }).then (players => players.map (player => player.birthday));
// ✗ birthday was not selected

const squadOfThree = readSquad ({ team: 3 });
// ✗ the filter reads p.teamId
