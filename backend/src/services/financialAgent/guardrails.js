/**
 * guardrails.js
 * Keeps the Financial Agent on-topic and keeps sensitive data out of prompts.
 *
 * The system prompt (see orchestrator.js) already instructs the model to
 * refuse unrelated questions, but we don't rely on that alone — a cheap
 * keyword check runs first so an obviously off-topic message ("write me a
 * poem") never even reaches OpenAI. Ambiguous messages still go to the
 * model, which has the same refusal instruction as a second layer.
 */

const REFUSAL_MESSAGE =
  "I am your financial assistant. I can help you understand your money, spending, investments, loans, savings, budgeting and financial goals."

// Short, unambiguous requests that are clearly outside personal finance.
// Deliberately narrow — anything not caught here falls through to the LLM,
// which has its own refusal instructions and far better judgment on
// borderline cases than a keyword list ever could.
const OFF_TOPIC_PATTERNS = [
  /\bwho is\b/i,
  /\bwrite (me )?a (poem|song|story|joke)\b/i,
  /\btell me a joke\b/i,
  /\bsolve (this )?(code|coding|leetcode|programming)\b/i,
  /\bgenerate (an? )?image\b/i,
  /\btranslate this\b/i,
  /\bwhat('s| is) the weather\b/i,
  /\brecipe for\b/i,
]

function isObviouslyOffTopic(message) {
  return OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(message))
}

// Masks strings that shouldn't reach the LLM (or logs) even though they're
// pulled from the user's own data — defense in depth per the privacy
// requirement, not a substitute for not collecting them in the first place.
const UPI_ID_PATTERN = /\b[\w.\-]{2,}@[a-zA-Z]{2,}\b/g
const CARD_OR_ACCOUNT_PATTERN = /\b\d{9,19}\b/g
const PHONE_PATTERN = /\b[6-9]\d{9}\b/g

function maskSensitive(text) {
  if (typeof text !== 'string' || !text) return text
  return text
    .replace(UPI_ID_PATTERN, '[upi-id]')
    .replace(CARD_OR_ACCOUNT_PATTERN, (match) => `[masked-${match.slice(-4)}]`)
    .replace(PHONE_PATTERN, '[phone]')
}

module.exports = { REFUSAL_MESSAGE, isObviouslyOffTopic, maskSensitive }
