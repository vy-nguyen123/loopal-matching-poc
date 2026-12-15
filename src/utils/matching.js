// Fixed slots avoid date parsing and calendar complexity in this experiment.
export const timeSlots = [
  { id: 'friday', label: 'Friday 18:00–21:00', durationMinutes: 180 },
  { id: 'saturday', label: 'Saturday 14:00–17:00', durationMinutes: 180 },
  { id: 'sunday', label: 'Sunday 14:00–17:00', durationMinutes: 180 },
]

export function findMatches(members, activities, slots = timeSlots) {
  // An empty group or invalid budget must not produce misleading matches.
  if (members.length === 0) {
    throw new Error('Add at least one member before running matching.')
  }
  if (members.some(member => !Number.isFinite(member.maxBudget) || member.maxBudget < 0)) {
    throw new Error('Enter a valid budget of €0 or more for every member.')
  }

  // Rule 1: a slot is common only when every member has selected it.
  const commonSlots = slots.filter(slot =>
    members.every(member => member.availableSlots.includes(slot.id)),
  )

  // Rule 2: the lowest budget protects the member who can spend the least.
  const safeBudget = Math.min(...members.map(member => member.maxBudget))
  const matches = []
  const excludedActivities = []

  for (const activity of activities) {
    const reasons = []
    // Rule 3: each activity must be affordable for every member.
    if (activity.pricePerPerson > safeBudget) {
      reasons.push(`Costs €${activity.pricePerPerson.toFixed(2)} per person, above the €${safeBudget.toFixed(2)} safe budget.`)
    }

    // Rule 4: the entire activity must fit inside a common slot.
    const fittingSlots = commonSlots.filter(slot => activity.durationMinutes <= slot.durationMinutes)
    if (commonSlots.length === 0) {
      reasons.push('No time slot is shared by all members.')
    } else if (fittingSlots.length === 0) {
      reasons.push(`Needs ${activity.durationMinutes} minutes, longer than any common time slot.`)
    }

    // Rule 5: return every valid time/activity combination, or explain exclusion.
    if (reasons.length === 0) {
      for (const slot of fittingSlots) {
        matches.push({ slot, activity })
      }
    } else {
      excludedActivities.push({ activity, reasons })
    }
  }

  // Rule 6: explain the cause when there are no results.
  let message = `${matches.length} suitable meetup combinations found.`
  if (commonSlots.length === 0) {
    message = 'No match: choose at least one time slot that everyone can attend.'
  } else if (activities.length === 0) {
    message = 'No match: the activity dataset is empty.'
  } else if (matches.length === 0) {
    message = 'No match: no activity fits both the safe budget and a common time slot. Check the exclusion reasons below.'
  }
  return { commonSlots, safeBudget, matches, excludedActivities, message }
}

// Shared demo setup lets the UI and tests load the same inputs.
// These are input changes only; findMatches always calculates the results.
export function createScenario(number, defaultMembers, defaultActivities) {
  const members = defaultMembers.map(member => ({
    ...member,
    availableSlots: [...member.availableSlots],
  }))
  let activities = defaultActivities.map(activity => ({ ...activity }))
  if (number === 2) {
    members[0].maxBudget = 8
  } else if (number === 3) {
    members[0].availableSlots = ['friday']
    members[1].availableSlots = ['saturday']
    members[2].availableSlots = ['sunday']
    members[3].availableSlots = ['friday', 'saturday']
  } else if (number === 4) {
    members[0].maxBudget = 0
    activities = activities.filter(activity => activity.pricePerPerson > 0)
  }
  return { members, activities }
}
