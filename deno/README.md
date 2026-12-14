# RefQL
A library for writing type-safe relational queries in TypeScript, with rich IntelliSense and less boilerplate.

## Read related data
Select the fields u need, including fields from referenced tables.

```ts
import refql from "./refql";

const { Player, Team } = refql.tables.public;

const readPlayers = Player ([
  "id",
  "firstName",
  Team (["name"])
]);

const players = await readPlayers ();
```

<img width="682" height="412" alt="RefQL example" src="https://raw.githubusercontent.com/tureluren/refql/main/example.gif">

## Compare with other libraries
The examples below select the same fields: a player's `id`, `firstName` and the `name` of its team. The database tables and relations are assumed to be defined already. U can use [schema introspection](#introspect-the-database-schema) to generate them automatically. The syntax differs between libraries and versions.

### RefQL

```ts
const readPlayers = Player ([
  "id",
  "firstName",
  Team (["name"])
]);

const players = await readPlayers ();
```

### Drizzle ORM (relational queries)

```ts
const readPlayers = db.query.player.findMany ({
  columns: {
    id: true,
    firstName: true
  },
  with: {
    team: {
      columns: { name: true }
    }
  }
});

const players = await readPlayers;
```

### Kysely (PostgreSQL)

```ts
import { jsonObjectFrom } from "kysely/helpers/postgres";

const readPlayers = db
  .selectFrom ("player")
  .select (eb => [
    "player.id",
    "player.firstName",
    jsonObjectFrom (
      eb.selectFrom ("team")
        .select ("team.name")
        .whereRef ("team.id", "=", "player.teamId")
    ).as ("team")
  ]);

const players = await readPlayers.execute ();
```

### Prisma ORM (Prisma Client 7)

```ts
const readPlayers = prisma.player.findMany ({
  select: {
    id: true,
    firstName: true,
    team: {
      select: { name: true }
    }
  }
});

const players = await readPlayers;
```

RefQL uses a shorter syntax for this example. U can select referenced tables directly, without writing `select`, `with` or joins. All four libraries support type-safe queries; this is a comparison of the API, not a performance benchmark.

### Less syntactic noise

With RefQL, u can select fields by just writing `"id"` and `"firstName"`, instead of `id: true` and `firstName: true` as in the Drizzle and Prisma examples above. This keeps the query shorter and avoids repeating `true` for every field.

The difference becomes more noticeable when reading nested relations. U can see which fields and related tables are selected without going through extra configuration objects. RefQL keeps the focus on the data u want to read, while still providing TypeScript inference and IntelliSense.

The Kysely example assumes `player.teamId` references `team.id`, and uses the PostgreSQL JSON helper to return a nested `team` object. The Prisma example uses the Prisma Client 7 API; Prisma ORM 8 has a different API.

## Installation
```bash
npm install refql 
```

## Create RefQL instance
```ts
// refql.ts
import postgres from "https://deno.land/x/postgresjs/mod.js";
import RefQL from "https://deno.land/x/refql/mod.ts";

const pool = postgres ({
  // ...pool options
});

const querier = (query: string, values: any[]) =>
  pool.query (query, values).then(({ rows }) => rows)

const refql = RefQL ({ 
  querier
});

export default refql;
```

## Introspect the database schema

Schema introspection currently only works with PostgreSQL and should be run separately from the main project.

```ts
import refql from "./refql";

refql.introspect().then(() => {
  console.log("RefQL Tables stored inside node_modules/.refql");
})
```

## Plain JavaScript with HinMil

Not using TypeScript? RefQL also ships [HinMil](https://github.com/tureluren/hinmil) types: Haskell-like type signatures that are checked in plain `.js` files, without a build step. `introspect ()` writes them for your schema next to the TypeScript types, so a plain JavaScript project gets the same checks: the selected fields of every query, the parameters of its filters, and the `null` of `Table.one`.

```js
const { Player, Position } = refql.tables.public;
const { teamId } = Player.props;

const readSquad = Player ([
  "firstName",
  "lastName",
  Position (["name"]),
  teamId.eq (p => p.teamId)
]);
// readSquad :: { teamId :: Number } -> Promise e [{ firstName :: String, lastName :: String, position :: { name :: String } }]

readSquad ({ teamId: 1 }).then (players => players.map (player => player.birthday));
// ✗ Property 'birthday' does not exist on type '{ firstName :: String, lastName :: String, position :: { name :: String } }'

readSquad ({ team: 1 });
// ✗ Missing required field 'teamId' on argument; expected '{ teamId :: Number }'
```

[Try it in the browser](https://tureluren.github.io/hinmil/playground/#load=https://raw.githubusercontent.com/tureluren/refql/main/playground/hinmil.json): the HinMil playground with RefQL's test schema, nothing to install.

## Easily read referenced data using an `RQLTag`

```ts
import refql from "./refql";

const { Player, Team, League, Rating, Goal, Assist, Game } = refql.tables.public;

const { id } = Team.props;

// select components to create an RQLTag
const readTeamById = Team ([
  Player ([
    Rating,
    Goal,
    Assist
  ]),
  League,
  Game,
  id.eq<{ id: number }> (p => p.id)
]);

// run the RQLTag
readTeamById ({ id: 1 }).then(console.log);

// [
//   {
//     name: "FC Horgawid",
//     players: [
//       {
//         firstName: "Clifford",
//         lastName: "Morton",
//         rating: { acceleration: 71, finishing: 41, positioning: 83 },
//         goals: [{  ownGoal: false, minute: 74 }, ...],
//         assists: [{ goalId: 13, playerId: 9 }, ...]
//       },
//       ...
//     ],
//     league: { name: "Falkland Islands league" },
//     games: [
//       {
//         homeTeamId: 1,
//         awayTeamId: 8,
//         result: "0 - 2"
//       },
//       ...
//     ]
//   }
// ];
```

## Table of contents
* [Plain JavaScript with HinMil](#plain-javascript-with-hinmil)
* [Fantasy Land interoperability](#fantasy-land-interoperability)
* [Options](#options)
* [Querier](#querier)
* [Tables and references](#tables-and-references)
* [Operator mix](#operator-mix)
* [Insert, update and delete](#insert-update-and-delete)
* [SQLTag](#sqltag)

## Fantasy Land interoperability
<a href="https://github.com/fantasyland/fantasy-land"><img width="82" height="82" alt="Fantasy Land" src="https://raw.github.com/puffnfresh/fantasy-land/master/logo.png"></a>

Both `RQLTag` and [`SQLTag`](#sqltag) are `Semigroup` and `Monoid` structures. An empty tag is their identity; for an `RQLTag`, it must come from the same table as the other operand.

```ts
import refql from "./refql";

const { Player, Team } = refql.tables.public;

const readPart1 = Player ([
  "id",
  "firstName",
  Team (["id"])
]);

const readPart2 = Player ([
  "lastName",
  Team (["name"])
]);

const readPage =
  readPart1
    .concat (readPart2)
    .concat (Player ([
      Limit<{ limit: number }> (p => p.limit),
      Offset<{ offset: number }> (p => p.offset)
    ]));

readPage ({ limit: 1, offset: 0 }).then (console.log);

// [
//   {
//     id: 1,
//     firstName: "Christine",
//     lastName: "Hubbard",
//     team: { id: 1, name: "FC Agecissak" }
//   }
// ];
```

### Semigroup and Monoid laws

`RQLTag.concat` is associative. For tags created from the same table, both groupings compile to the same query:

```ts
const a = Player (["id"]);
const b = Player (["firstName"]);
const c = Player (["lastName"]);

const left = a.concat (b).concat (c);
const right = a.concat (b.concat (c));

left.compile ({}); // Same query and output as right.compile ({}).
```

An empty tag is the identity for `concat`, so `RQLTag` also satisfies the `Monoid` identity laws:

```ts
const empty = Player ([]);
const tag = Player (["id", "firstName"]);

empty.concat (tag); // Left identity: same query and output as tag.
tag.concat (empty); // Right identity: same query and output as tag.
```

There is an intentional distinction between running an empty tag by itself and using it as a `concat` operand. `Player ([])` is an empty query description: it contains no selection, filter, ordering, limit, or offset nodes. When it is the final standalone query, RefQL's compiler applies its default projection and selects all table fields:

```ts
Player ([]) ();
// Output: all Player fields.
```

During composition, the same empty description contributes no nodes and therefore acts as the `Monoid` identity:

```ts
Player (["id", "firstName"]).concat (Player ([])) ();
// Output: { id, firstName }
```

The select-all behavior is thus a final compiler fallback, not an explicit selection stored in the empty tag. A filter-only tag similarly contributes its filter but does not change another tag's projection:

```ts
const { firstName } = Player.props;
const namedPlayers = Player ([
  firstName.eq ("Christine")
]);

Player (["id"]).concat (namedPlayers) ();
// Output: { id }; the firstName filter is applied.
```

To add a field that another operand omitted, select it explicitly:

```ts
const { firstName } = Player.props;
const withoutFirstName = Player ([firstName.omit ()]);

withoutFirstName.concat (Player ([]));
// firstName remains omitted because the empty tag is the identity.

withoutFirstName.concat (Player (["firstName"]));
// firstName is selected because the right operand explicitly requests it.
```

An empty `SQLTag` is empty both standalone and during composition. It satisfies the same left and right identity laws without an `RQLTag`-style select-all fallback:

```ts
const emptySQL = sql``;
const query = sql`select id, first_name from player`;

emptySQL.concat (query); // Left identity: the same SQLTag as query.
query.concat (emptySQL); // Right identity: the same SQLTag as query.
```


## Options
```ts
import postgres from "https://deno.land/x/postgresjs/mod.js";
import RefQL from "https://deno.land/x/refql/mod.ts";

const pool = postgres ({
  // ...pool options
});

const pgQuerier = (query: string, values: any[]) =>
  pool.query (query, values).then(({ rows }) => rows)

const refql = RefQL ({
  // querier
  querier: pgQuerier,

  // database case type - optional
  casing: "snake_case",

  // schemas to introspect; an empty array introspects all schemas - optional
  schemas: ["public"],

  // sign used for parameterized queries - optional
  parameterSign: "$",

  // using indexed parameters or not ($1, $2, ...) - optional
  indexedParameters: true,

  // run tag and transform result - optional
  runner: (tag, params) => tag.run (params)
});
```

## Querier
The querier should have the type signature `<T>(query: string, values: any[]) => Promise<T[]>`. This function is a necessary in-between piece to make RefQL independent from database clients. This allows you to choose your own client. This is also the place where you can debug or transform a query before it goes to the database or when the result is obtained. Example of a querier for mySQL:

```ts
import * as mySQL from "https://deno.land/x/mysql2/mod.ts";
import RefQL from "https://deno.land/x/refql/mod.ts";

const mySQLPool = mySQL.createPool ({
  // ...pool options
});

const mySQLQuerier = <T>(query: string, values: any[]): Promise<T[]> =>
  new Promise ((res, rej) => {
    mySQLPool.query (query, values, (error, rows) => {
      if (error) {
        rej (error);
        return;
      }
      res (rows as T[]);
    });
  });

const refql = RefQL ({
  querier: mySQLQuerier,
  parameterSign: "?",
  indexedParameters: false
});
```

### Convert Promise output to something else using the runner 
U can use [Module augmentation](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation) in TypeScript to register another container type.

```ts
import RefQL, { Selectable } from "https://deno.land/x/refql/mod.ts";

declare module "refql" {
  interface RQLTag<TableId extends string = any, Props = any, Components extends Selectable<TableId, Props>[] = Selectable<TableId, Props>[], Params = any, Output = any> {
    (params?: Params): Task<Output>;
  }
}

class Task<Output> {
  fork: (rej: (e: any) => void, res: (x: Output[]) => void) => void;

  constructor(fork: (rej: (e: any) => void, res: (x: Output[]) => void) => void) {
    this.fork = fork;
  }
}

// transformation function
const promiseToTask = <Output>(p: Promise<Output>) =>
  new Task<Output> ((rej, res) => p.then (res).catch (rej));

const { tables }  = RefQL ({
  // ...refql options
  runner: (tag, params) => promiseToTask (tag.run (params))
});

const { Player } = tables;

const readFirstTen = Player ([
  id.asc(),
  "firstName",
  "lastName",
  Limit (10),
]);

// `fork` instead of `then`
readFirstTen ().fork (console.error, console.log);

// [
//   { id: 1, firstName: "Christine", lastName: "Hubbard" },
//   { id: 2, firstName: "Emily", lastName: "Mendez" },
//   { id: 3, firstName: "Stella", lastName: "Kubo" },
//   { id: 4, firstName: "Celia", lastName: "Misuri" },
//   { id: 5, firstName: "Herbert", lastName: "Okada" },
//   { id: 6, firstName: "Terry", lastName: "Bertrand" },
//   { id: 7, firstName: "Fannie", lastName: "Guerrero" },
//   { id: 8, firstName: "Lottie", lastName: "Warren" },
//   { id: 9, firstName: "Leah", lastName: "Kennedy" },
//   { id: 10, firstName: "Lottie", lastName: "Giraud" }
// ];
```

## Tables and references
For now, introspection only works for PostgreSQL databases. The example below shows how u can define tables and describe their references to other tables. Relationships are created by passing the table name as a string instead of passing a `Table` object. This is to avoid circular dependency problems. `Tables` are uniquely identifiable by the combination schema and tableName `(<schema>.<tableName>)`.

```ts
import { 
  BelongsTo, BelongsToMany, HasMany, HasOne, 
  NumberProp, Offset, StringProp,
} from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";;

const { Table } = refql;

const Player = Table ("player", [
  NumberProp ("id"),
  StringProp ("firstName", "first_name"),
  StringProp ("lastName", "last_name"),
  BelongsTo ("team", "public.team"),
  HasOne ("rating", "rating"),
  HasMany ("goals", "goal"),
  BelongsToMany ("games", "game")
]);
```

### Ref info
RefQL tries to link 2 tables based on logical column names, using the "casing" option. You can always point RefQL in the right direction if this doesn't work for you by specifying refs yourself.

```ts
const playerBelongsToManyGames = BelongsToMany ("games", "game", {
  lRef: ["id"],
  rRef: ["id"],
  lxRef: ["player_id"],
  rxRef: ["game_id"],
  xTable: "game_player"
});
```

## Operator mix

Use `required` to read only Games that contain a non-own Goal from the 80th minute onward:

```ts
const { Game, Goal, Player } = refql.tables.public;

const readGamesWithLateGoals = Game ([
  "id",
  "result",
  Goal.required ([
    Goal.props.minute.gte (80),
    Goal.props.ownGoal.eq (false),
    Player (["firstName", "lastName"])
  ])
]);

// run
readGamesWithLateGoals ().then (console.log);

// [
//   {
//     id: 12,
//     result: "1 - 2",
//     goals: [
//       {
//         minute: 84,
//         ownGoal: false,
//         player: { firstName: "Arthur", lastName: "Graham" }
//       }
//     ]
//   },
//   ...
// ];
```

Use `one` for a Team detail query where the requested Team must exist:

```ts
const { League, Team, Player } = refql.tables.public;

const readTeamById = Team.one ([
  "id",
  "name",
  "active",
  League (["name"]),
  Player (["id", "firstName", "lastName"]),
  Team.props.id.eq<{ teamId: number }> (p => p.teamId)
]);

// run
readTeamById ({ teamId: 1 }).then (console.log);

// {
//   id: 1,
//   name: "FC Horgawid",
//   active: true,
//   league: { name: "Falkland Islands league" },
//   players: [
//     { id: 1, firstName: "Christine", lastName: "Hubbard" },
//     { id: 2, firstName: "Emily", lastName: "Mendez" },
//     ...
//   ]
// };
```

Use `one` with `false` when a Game may not have a Goal. Sorting by minute returns its latest Goal when one exists:

```ts
const { Goal, Player } = refql.tables.public;

const readLatestGoal = Goal.one ([
  "gameId",
  Goal.props.minute.desc (),
  Player (["firstName", "lastName"]),
  Goal.props.gameId.eq<{ gameId: number }> (p => p.gameId)
], false);

// run
readLatestGoal ({ gameId: 42 }).then (console.log);

// {
//   gameId: 42,
//   minute: 87,
//   player: { firstName: "Arthur", lastName: "Graham" }
// };

readLatestGoal ({ gameId: 43 }).then (console.log);

// null;
```

Use `exists` to filter a parent independently from the projected relation. This returns every Team in a League, but only for Leagues having at least one active Team:

```ts
const { League, Team } = refql.tables.public;

const readLeaguesWithAnActiveTeam = League ([
  "id",
  "name",
  Team (["id", "name", "active"]),
  Team.exists ([Team.props.active.eq (true)])
]);

// run
readLeaguesWithAnActiveTeam ().then (console.log);

// [
//   {
//     id: 1,
//     name: "Falkland Islands league",
//     teams: [
//       { id: 1, name: "FC Horgawid", active: true },
//       { id: 2, name: "FC Agecissak", active: false },
//       ...
//     ]
//   },
//   ...
// ];
```

At the root, `exists` returns a boolean:

```ts
const hasActiveTeams = Team.exists ([Team.props.active.eq (true)]);

hasActiveTeams ().then (console.log);

// true;
```

Fragments for the same relation merge their selected fields. `one` wins over collection cardinality and `required` makes the merged relation mandatory, independent of fragment order or grouping:

```ts
const { Team, Player } = refql.tables.public;

const readTeamWithFirstPlayer = Team.one ([
  "id",
  Player.one (["id", Player.props.id.asc ()]),
  Player (["firstName", "lastName"]),
  Team.props.id.eq (1)
]);

// run
readTeamWithFirstPlayer ().then (console.log);

// {
//   id: 1,
//   players: { id: 1, firstName: "Christine", lastName: "Hubbard" }
// };
```

```ts
import { NumberProp } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Player } = tables.public;

// subselect
const goalCount = NumberProp ("goalCount", sql`
  select cast(count(*) as int) from goal
  where goal.player_id = player.id
`);

const { teamId, firstName, lastName } = Player.props;

const readStrikers = Player ([
  goalCount.gt (7),
  teamId.eq (1)
]);

const searchStrikers = Player ([
  lastName
    .iLike<{ q: string }> (p => p.q)
    .or (firstName.iLike<{ q: string }> (p => p.q))
    // order by lastName asc
    .asc ()
]);

const readPlayerPage = Player ([
  Limit (5),
  Offset (0)
]);

const readStrikersPage =
  readStrikers
    .concat (searchStrikers)
    .concat (readPlayerPage);

// run
readStrikersPage ({ q: "Gra%" }).then (console.log);

// [
//   {
//     id: 14,
//     firstName: "Arthur",
//     lastName: "Graham",
//     goalCount: 14,
//     teamId: 1
//   }
// ];
```

## Insert, update and delete

### Insert

```ts
import { Values } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Team } = tables.public;

// `rows` contains the inserted teams
const byIds = sql<{rows: { id: number }[]}>`
  and id in ${Values(({ rows }) => rows.map(r => r.id))} 
`;

// `RQLTags` created from `Team` will be concatenated and used for the return value.
// If there are no `RQLTags`, all fields of the team will be returned.
const insertTeam = Team.insert([
  Team([
    "id",
    "name",
    byIds
  ]),

  Team([
    "active",
    "leagueId"
  ])
]);

// Fields that are not nullable and don't have a default value are required
insertTeam({ data: [{ name: "New Team", leagueId: 1 }] })
  .then(console.log);

// [{
//   id: 84,
//   name: "New Team",
//   active: true,
//   leagueId: 1
// }];
```

### Update
```ts
import { Values } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Team } = tables.public;

// `rows` contains the inserted teams
const byIds = sql<{rows: { id: number }[]}>`
  and id in ${Values (({ rows }) => rows.map (r => r.id))} 
`;

const updateTeamById = Team.update ([
  // filter teams
  id.eq<{ id: number }> (p => p.id),

  // return value
  Team ([byIds])
]);

updateTeamById ({ data: { name: "Updated Team" }, id: 86 })
  .then (console.log);

// [{
//   id: 84,
//   name: "Updated Team",
//   active: true,
//   leagueId: 1
// }];
```

### Delete
```ts
import refql from "./refql";

const { Team } = refql.tables.public;

// all team's fields will be returned
const deleteTeam = Team.delete ([
  id.eq<{ id: number }> (p => p.id)
]);

deleteTeam ({ id: 84 })
  .then (console.log);

// [{
//   id: 84,
//   name: "Updated Team",
//   active: true,
//   leagueId: 1
// }];
```

## SQLTag
If something can't be done by using the functions provided by RefQL, use `sql`.

```ts
import { NumberProp } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Player } = tables.public;

const goalCount = NumberProp ("goalCount", sql`
  select count(*) from goal
  where goal.player_id = player.id
`);

const readTopScorers = Player ([
  "id",
  "firstName",
  "lastName",
  goalCount,
  sql`
    and (
      select count(*) from goal
      where goal.player_id = player.id
    ) > 15
  `
]);

readTopScorers ().then (console.log);

// [
//   { id: 44, firstName: "Lester", lastName: "Rhodes", goalCount: 16 },
//   { id: 373, firstName: "Lucinda", lastName: "Moss", goalCount: 17 }
// ];

```

### Raw
With the Raw data type it's possible to inject values as raw text into the query.

```ts
import { Raw } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Player } = tables.public;

// dynamic properties
const idField = "id";
const bdField = "birthday";

const readPlayerById = sql<{ id: number }>`
  select id, last_name, age (${Raw (bdField)})::text
  from ${Player} where ${Raw (idField)} = ${p => p.id}
`;

// query: select id, last_name, age (birthday)::text from player where id = $1
// values: [1]

readPlayerById ({ id: 1 }).then (console.log);

// [ { id: 1, last_name: "Hubbard", age: "26 years 1 mon 15 days" } ];
```

### Values
Useful when you want to create dynamic queries, such as inserts or queries with the `in` operator.

```ts
import { Values } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Player } = tables.public;

// select id, last_name from player where id in ($1, $2, $3)
const selectPlayers = sql<{ ids: number[]}>`
  select id, last_name
  from ${Player}
  where id in ${Values (p => p.ids)}
`;

selectPlayers ({ ids: [1, 2, 3] }).then (console.log);

// [
//   { id: 1, last_name: "Hubbard" },
//   { id: 2, last_name: "Mendez" },
//   { id: 3, last_name: "Kubo" }
// ];

```

### Values2D
Useful for batch inserts.

```ts
import { Raw, Values, Values2D } from "https://deno.land/x/refql/mod.ts";
import refql from "./refql";

const { sql, tables } = refql;

const { Player } = tables.public;

interface Player {
  first_name: string;
  last_name: string;
}

const insertBatch = sql<{ fields: (keyof Player)[]; data: Player[] }, Player[]>`
  insert into ${Player} (${Raw (p => p.fields.join (", "))})
  values ${Values2D (p => p.data.map (x => p.fields.map (f => x[f])))}
  returning *
`;

insertBatch ({
  fields: ["first_name", "last_name"],
  data: [
    { first_name: "John", last_name: "Doe" },
    { first_name: "Jane", last_name: "Doe" },
    { first_name: "Jimmy", last_name: "Doe" }
  ]
}).then (console.log);

// [
//   { id: 1020, first_name: "John", last_name: "Doe" },
//   { id: 1021, first_name: "Jane", last_name: "Doe" },
//   { id: 1022, first_name: "Jimmy", last_name: "Doe" }
// ];
```