// @title RefQL: games with late goals
// @description required keeps only games that have such a goal; the filters on Goal are checked against its columns.
import RefQL from "refql";

// querier :: (String, [Any]) -> Promise Error [Any]
const querier = (query, values) => Promise.resolve ([]);

const { tables } = RefQL ({ querier });
const { Game, Goal, Player } = tables.public;

const readGamesWithLateGoals = Game ([
  "id",
  "result",
  Goal.required ([
    Goal.props.minute.gte (80),
    Goal.props.ownGoal.eq (false),
    Player (["firstName", "lastName"])
  ])
]);

// scorers :: () -> Promise Error [String]
const scorers = () =>
  readGamesWithLateGoals ().then (games =>
    games.flatMap (game => game.goals.map (goal => goal.player.lastName + " (" + goal.minute + "')")));

const typo = Game (["id", "reslt"]);
// ✗ 'reslt' is not a column of Game
