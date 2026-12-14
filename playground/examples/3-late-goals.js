// @title RefQL: late goals
// @description required keeps only the games that have such a goal. The filters are props of Goal, and the nested rows are typed all the way down.
import RefQL from "refql";

// querier :: (String, [Any]) -> Promise Error [Any]
const querier = (query, values) => Promise.resolve ([]);

const { tables } = RefQL ({ querier });
const { Game, Goal, Player } = tables.public;
const { minute, ownGoal } = Goal.props;

const readLateGoals = Game ([
  "result",
  Goal.required ([
    "minute",
    Player (["lastName"]),
    minute.gte (80),
    ownGoal.eq (false)
  ])
]);

// lateGoalReport :: () -> Promise Error [String]
const lateGoalReport = () =>
  readLateGoals ().then (games =>
    games.map (game =>
      game.result + ": " + game.goals.map (goal => goal.player.lastName + " " + goal.minute + "'").join (", ")));

const readGoalDetails = Goal (["minute", "ownGoall"]);
// ✗ ownGoall is not a column of Goal
