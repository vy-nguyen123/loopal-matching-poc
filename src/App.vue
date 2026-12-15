<script setup>
import { ref } from 'vue'
import defaultMembers from './data/members.json'
import defaultActivities from './data/activities.json'
import { timeSlots, createScenario, findMatches } from './utils/matching.js'

const members = ref([])
const activities = ref([])
const selectedScenario = ref(1)
const results = ref(null)
const error = ref('')
const scenarioNames = ['Successful Match', 'Different Budgets', 'No Common Availability', 'No Affordable Activity']

function loadScenario(number) {
  const scenario = createScenario(number, defaultMembers, defaultActivities)
  members.value = scenario.members
  activities.value = scenario.activities
  selectedScenario.value = number
  clearResults()
}

// Clear old results whenever inputs change so they cannot look up to date.
function clearResults() {
  results.value = null
  error.value = ''
}

function runMatching() {
  clearResults()
  try {
    results.value = findMatches(members.value, activities.value)
  } catch (problem) {
    error.value = problem.message
  }
}

loadScenario(1)
</script>

<template>
  <main>
    <header>
      <p class="muted">Sprint 5 · Technical proof of concept</p>
      <h1>LOOPAL — Smart Meetup Matching</h1>
      <p>Find a time and an activity that work for all four friends.</p>
    </header>

    <section aria-labelledby="scenarios-heading">
      <h2 id="scenarios-heading">1. Load a test scenario</h2>
      <div class="scenario-buttons">
        <button v-for="(name, index) in scenarioNames" :key="name" type="button"
          :aria-pressed="selectedScenario === index + 1" @click="loadScenario(index + 1)">
          Scenario {{ index + 1 }} — {{ name }}
        </button>
      </div>
      <p class="muted">Loaded: {{ scenarioNames[selectedScenario - 1] }}. You can edit the inputs below.</p>
      <p v-if="selectedScenario === 4">This scenario uses only paid activities and starts with a €0 safe budget.</p>
    </section>

    <form @submit.prevent="runMatching" @change="clearResults">
      <section aria-labelledby="members-heading">
        <h2 id="members-heading">2. Set availability and budgets</h2>
        <p>Budgets are shown for this demonstration. In the actual app, personal budgets would be private.</p>
        <div class="member-grid">
          <fieldset v-for="member in members" :key="member.id">
            <legend>{{ member.name }}</legend>
            <label v-for="slot in timeSlots" :key="slot.id" class="checkbox-label">
              <input v-model="member.availableSlots" type="checkbox" :value="slot.id" />
              {{ slot.label }}
            </label>
            <label :for="`budget-${member.id}`" class="budget-label">Maximum budget (€ per person)</label>
            <input :id="`budget-${member.id}`" v-model.number="member.maxBudget" type="number" min="0" step="0.01" required @input="clearResults" />
          </fieldset>
        </div>
      </section>
      <button class="primary" type="submit">Run matching</button>
      <p v-if="error" role="alert" class="notice">{{ error }}</p>
    </form>

    <section aria-labelledby="results-heading" aria-live="polite">
      <h2 id="results-heading">3. Matching results</h2>
      <p v-if="!results">Run matching to calculate results from the current inputs.</p>
      <template v-else>
        <p><strong>Safe budget limit:</strong> €{{ results.safeBudget.toFixed(2) }} per person</p>
        <p class="muted">This uses the lowest personal budget: a simplified experiment, not the full group budget voting feature.</p>
        <h3>Common available time slots</h3>
        <ul v-if="results.commonSlots.length">
          <li v-for="slot in results.commonSlots" :key="slot.id">{{ slot.label }} ({{ slot.durationMinutes }} minutes)</li>
        </ul>
        <p v-else>None — there is no time slot when everyone is available.</p>
        <p class="notice">{{ results.message }}</p>
        <h3>Suitable activities and meetup combinations ({{ results.matches.length }})</h3>
        <div v-for="slot in results.commonSlots" :key="slot.id" class="match-group">
          <h4>{{ slot.label }}</h4>
          <ul v-if="results.matches.some(match => match.slot.id === slot.id)">
            <li v-for="match in results.matches.filter(match => match.slot.id === slot.id)" :key="match.activity.id">
              {{ match.activity.name }} — €{{ match.activity.pricePerPerson.toFixed(2) }} per person · {{ match.activity.durationMinutes }} minutes
            </li>
          </ul>
          <p v-else>No suitable activities for this time slot.</p>
        </div>
        <p v-if="!results.commonSlots.length">No suitable meetup combinations.</p>
        <h3>Excluded activities ({{ results.excludedActivities.length }})</h3>
        <ul v-if="results.excludedActivities.length">
          <li v-for="item in results.excludedActivities" :key="item.activity.id">
            <strong>{{ item.activity.name }}:</strong> {{ item.reasons.join(' ') }}
          </li>
        </ul>
        <p v-else>None — all activities fit at least one common time slot.</p>
      </template>
    </section>

    <section aria-labelledby="activities-heading">
      <h2 id="activities-heading">Activity dataset ({{ activities.length }})</h2>
      <div class="table-scroll">
        <table>
          <thead><tr><th scope="col">Activity</th><th scope="col">Price per person</th><th scope="col">Duration</th></tr></thead>
          <tbody>
            <tr v-for="activity in activities" :key="activity.id">
              <td>{{ activity.name }}</td><td>€{{ activity.pricePerPerson.toFixed(2) }}</td><td>{{ activity.durationMinutes }} minutes</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>
