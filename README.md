# LOOPAL — Smart Meetup Matching POC

A small technical experiment for Sprint 5 — UI & Technical Design, Digital Product Design at Thomas More, Belgium.

LOOPAL helps groups of 3–6 friends organise meetups using availability, personal budgets and activities. This POC uses four example friends to demonstrate whether simple rules can find suitable meetup combinations. It is not a complete application.

## Technologies

Vue 3, Vite, JavaScript, local JSON mock data and basic CSS. Tests use Node's built-in test runner. There is no backend, database, authentication, external API or additional UI library.

## Install and run

Use Node.js 24 LTS (the version used for verification was 24.16.0) and npm. From this project directory:

```sh
npm install
npm run dev
```

Open the local address printed by Vite (normally http://localhost:5173).

```sh
npm test
npm run build
npm run preview
```

`npm test` executes the matching tests. `npm run build` creates the production files in `dist`. `npm run preview` serves that build locally.

If Windows PowerShell blocks `npm.ps1`, use `npm.cmd` instead, for example `npm.cmd run dev`. No execution policy change is needed.

## Important files

```text
src/
  App.vue                 Page, editable inputs, scenario buttons and results
  main.js                 Starts Vue and loads the CSS
  style.css               Simple page styles
  data/
    members.json          Four example members and their starting inputs
    activities.json       Six example activities, including two free activities
  utils/
    matching.js           Fixed slots, matching rules and scenario input setup
    matching.test.js      Automated tests using the real JSON data
```

`package.json` lists dependencies and commands. `vite.config.js` enables Vue support. Start reading `matching.js` to understand the technical experiment, then `App.vue` to see how the page calls it.

## How matching works

`findMatches(members, activities, slots)` receives arrays of data and returns a result object. The third argument is optional; the application uses the three predefined 180-minute slots.

1. Reject an empty group or an invalid personal budget. Zero is a valid budget.
2. Keep a slot only if every member selected its ID in `availableSlots`.
3. Use the smallest `maxBudget` as the safe budget per person. This is not a total group budget.
4. For each activity, check that its price is less than or equal to that budget.
5. Check that its duration is less than or equal to each common slot's duration.
6. Add one match for every valid time/activity pair. Otherwise, add the activity to the excluded list with its reasons. An activity may have both a budget and duration reason.
7. Return the common slots, safe budget, matches, exclusions and a clear message, including when there are no matches.

For example, with a safe budget of €8, coffee at €6 for 60 minutes fits a 180-minute slot. Bowling at €14 fails the budget rule. The 240-minute museum trip fails the duration rule and also exceeds this budget.

`createScenario` changes only the starting inputs. It does not contain matching results. It copies the mock data so editing a scenario does not change the defaults. Every click on **Run matching** calls `findMatches` with the current inputs. Editing an input clears the previous results so they cannot appear current.

## JavaScript explained

| Code | Meaning in this POC |
| --- | --- |
| `filter()` | Creates an array containing only items that pass a check, such as common slots. |
| `every()` | Checks that all members selected a slot. |
| `includes()` | Checks whether a member's array contains a particular slot ID. |
| `map()` | Creates an array of budgets, or copies the starting data. |
| `Math.min(...budgets)` | Finds the lowest number. `...` passes the array's numbers as separate arguments. |
| `some()` | Checks whether at least one item meets a condition, such as an invalid budget. |
| `for...of` | Visits each activity or fitting time slot in a simple loop. |
| `push()` | Adds a match or explanation to an array. |
| `join(' ')` | Combines an activity's explanation sentences for display. |
| `toFixed(2)` | Displays a price with two decimal places. |
| `Number.isFinite()` | Checks that a budget is a real, finite number. |

`const` declares values that will not be reassigned; `let` allows reassignment. `if` chooses what to do when a condition is true. `return` sends the calculated result back to the caller. The spread syntax (`...`) also copies objects and arrays in the scenario setup. `throw new Error()` reports invalid inputs; `try/catch` in the page displays the message.

In Vue, `ref()` stores a value that the page can react to. `v-model` connects a checkbox or input to its data; `.number` asks Vue to convert numeric input into a number. `v-for` repeats elements, and `v-if` shows an element only when its condition is true. `@click` and `@submit.prevent` call functions when a button is clicked or the form is submitted; `.prevent` stops the browser from reloading the page.

## Demonstrating the four scenarios

Click a scenario button, then **Run matching**. A combination means one activity at one time, so the same activity on Friday and Saturday counts twice.

| Scenario | Common slots | Safe budget | Suitable activities | Combinations | Excluded activities |
| --- | --- | --- | --- | --- | --- |
| 1 — Successful Match | Friday, Saturday | €25 | Walk, picnic, coffee, bowling, escape room | 10 | Museum trip: 240 minutes exceeds the 180-minute slots |
| 2 — Different Budgets | Friday, Saturday | €8 | Walk, picnic, coffee | 6 | Bowling, escape room and museum trip: over budget; trip also too long |
| 3 — No Common Availability | None | €25 | None | 0 | All six: no slot shared by everyone |
| 4 — No Affordable Activity | Friday, Saturday | €0 | None | 0 | All four paid activities: over budget; trip also too long |

Scenario 4 deliberately filters the mock dataset to paid activities. Free activities remain in the default JSON, and reloading Scenario 1 restores them. With free activities included, a €0 budget should still produce free matches; that behavior is also tested.

To demonstrate recalculation, load Scenario 2, run matching, then change Alex's budget from €8 to €25 and run it again: the result increases from 6 to 10 combinations. Uncheck Alex's Friday slot and run again: only Saturday remains, with 5 combinations. Scenario buttons reset the inputs; changing them afterwards keeps the loaded scenario label as a reference.

## Verification

Executed successfully on 15 December 2026:

- `npm.cmd test`: 9 tests passed, 0 failed.
- `npm.cmd run build`: production build succeeded.
- Browser checks of all four scenario buttons and **Run matching** confirmed the table's actual results.
- Browser checks confirmed budget editing (6 → 10 combinations), checkbox editing (10 → 5), previous-result clearing and rejection of an empty budget.
- At a 375-pixel viewport, the page had no horizontal overflow.

Tests also cover exact price/duration boundaries, different slot durations, free activities with zero budget, an empty activity dataset, invalid budgets and resetting scenarios without changing the source data. The automated test file tests matching logic; browser checks were separate verification, not an additional installed test framework.

## Current limitations

- Four fixed members; adding/removing members is not part of this POC.
- Only three predefined slots, each three hours long. No actual dates, time zones, partial overlaps or overnight meetings.
- Budgets are visible only for demonstration. The actual application would keep personal budgets private. This POC provides no privacy protection.
- The lowest budget is a simplified experimental rule, not the complete group budget voting feature.
- Mock prices are fixed and illustrative. The picnic assumes people bring their own food. Transport, food extras, bookings, opening hours and live prices are not considered.
- No preferences, ranking, location matching, voting or automatic booking. Every member must attend.
- Refreshing the page resets edits; nothing is stored.
- Input validation covers member budgets and empty groups. The local JSON activity data and fixed slot definitions are trusted; arbitrary external data would need more validation.
- If a future slot has a different duration, an activity can match one slot and fail another. The excluded list contains activities with no valid combination; matching combinations show exactly which slots fit.

## Possible next steps

Try the experiment with students, ask whether the explanations are understandable, then consider real date ranges, activity preferences and clearer budget voting rules. A later full application could add group editing, persistence and properly protected private budgets. These are outside this POC.
