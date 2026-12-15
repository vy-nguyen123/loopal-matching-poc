import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createScenario, findMatches } from './matching.js'

const members = JSON.parse(readFileSync(new URL('../data/members.json', import.meta.url), 'utf8'))
const activities = JSON.parse(readFileSync(new URL('../data/activities.json', import.meta.url), 'utf8'))

function runScenario(number) {
  const scenario = createScenario(number, members, activities)
  return findMatches(scenario.members, scenario.activities)
}

test('Scenario 1: five activities across two common slots produce ten matches', () => {
  const result = runScenario(1)
  assert.deepEqual(result.commonSlots.map(slot => slot.id), ['friday', 'saturday'])
  assert.equal(result.safeBudget, 25)
  assert.equal(result.matches.length, 10)
  assert.deepEqual([...new Set(result.matches.map(match => match.activity.id))], ['walk', 'picnic', 'coffee', 'bowling', 'escape'])
  assert.equal(result.excludedActivities.length, 1)
  assert.equal(result.excludedActivities[0].activity.id, 'trip')
  assert.match(result.excludedActivities[0].reasons[0], /240 minutes/)
})

test('Scenario 2: the lowest budget excludes expensive activities', () => {
  const result = runScenario(2)
  assert.equal(result.safeBudget, 8)
  assert.equal(result.commonSlots.length, 2)
  assert.equal(result.matches.length, 6)
  assert.deepEqual([...new Set(result.matches.map(match => match.activity.id))], ['walk', 'picnic', 'coffee'])
  assert.deepEqual(result.excludedActivities.map(item => item.activity.id), ['bowling', 'escape', 'trip'])
  assert.ok(result.excludedActivities.every(item => item.reasons.some(reason => reason.includes('safe budget'))))
  assert.equal(result.excludedActivities.find(item => item.activity.id === 'trip').reasons.length, 2)
})

test('Scenario 3: no shared availability excludes every activity', () => {
  const result = runScenario(3)
  assert.equal(result.commonSlots.length, 0)
  assert.equal(result.matches.length, 0)
  assert.equal(result.excludedActivities.length, 6)
  assert.ok(result.excludedActivities.every(item => item.reasons.includes('No time slot is shared by all members.')))
  assert.match(result.message, /everyone can attend/)
})

test('Scenario 4: a paid-only dataset has no affordable activity at zero budget', () => {
  const scenario = createScenario(4, members, activities)
  assert.ok(activities.some(activity => activity.pricePerPerson === 0))
  assert.equal(scenario.activities.length, 4)
  assert.ok(scenario.activities.every(activity => activity.pricePerPerson > 0))
  const result = findMatches(scenario.members, scenario.activities)
  assert.equal(result.commonSlots.length, 2)
  assert.equal(result.safeBudget, 0)
  assert.equal(result.matches.length, 0)
  assert.equal(result.excludedActivities.length, 4)
  assert.ok(result.excludedActivities.every(item => item.reasons.some(reason => reason.includes('safe budget'))))
  assert.match(result.message, /No match/)
})

test('changing inputs recalculates results and scenario reload restores defaults', () => {
  const scenario = createScenario(2, members, activities)
  scenario.members[0].maxBudget = 25
  assert.equal(findMatches(scenario.members, scenario.activities).matches.length, 10)
  scenario.members[0].availableSlots = ['sunday']
  assert.equal(findMatches(scenario.members, scenario.activities).matches.length, 0)
  assert.equal(runScenario(1).matches.length, 10)
  assert.equal(members[0].maxBudget, 25)
  assert.equal(activities.length, 6)
})

test('exact budget and duration limits are accepted, shorter slots are excluded', () => {
  const group = [{ maxBudget: 6, availableSlots: ['short', 'long'] }]
  const options = [{ id: 'coffee', pricePerPerson: 6, durationMinutes: 60 }]
  const slots = [{ id: 'short', durationMinutes: 59 }, { id: 'long', durationMinutes: 60 }]
  const result = findMatches(group, options, slots)
  assert.equal(result.matches.length, 1)
  assert.equal(result.matches[0].slot.id, 'long')
  assert.equal(result.excludedActivities.length, 0)
  const tooLong = findMatches(group, [{ ...options[0], durationMinutes: 61 }], slots)
  assert.equal(tooLong.matches.length, 0)
  assert.match(tooLong.excludedActivities[0].reasons[0], /61 minutes/)
})

test('zero budget still permits free activities in the default dataset', () => {
  const scenario = createScenario(1, members, activities)
  scenario.members[0].maxBudget = 0
  const result = findMatches(scenario.members, scenario.activities)
  assert.equal(result.matches.length, 4)
  assert.ok(result.matches.every(match => match.activity.pricePerPerson === 0))
})

test('empty activity dataset gives a clear message', () => {
  const result = findMatches(members, [])
  assert.equal(result.matches.length, 0)
  assert.match(result.message, /dataset is empty/)
})

test('empty groups and invalid budgets are rejected', () => {
  assert.throws(() => findMatches([], activities), /at least one member/)
  for (const budget of [-1, '', NaN, Infinity]) {
    assert.throws(() => findMatches([{ maxBudget: budget, availableSlots: [] }], activities), /valid budget/)
  }
})
