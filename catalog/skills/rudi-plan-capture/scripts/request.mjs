/**
 * Low-cost English routing hint for a host's current, authorized user turn.
 * Returns just a category. The worker still interprets intent and checks scope.
 */
export function requestCue(text) {
  if (typeof text !== "string" || !text.trim() || text.length > 2048) return "review";
  const line = text.trim().toLowerCase().replaceAll("’", "'").replaceAll("‘", "'");
  if (/[\r\n]/.test(line)) return "review";
  if (line.includes("?")) return "question";

  const body = line.replace(/^(?:so|ok|okay|yeah|yes)\b[ ,.!-]*/, "");
  if (/^(?:what if|maybe|suppose|we could|i wonder)\b/.test(body)) return "idea";
  if (/^i (?:prefer|usually|rarely|often|don'?t use|seldom)\b/.test(body)) return "context";
  if (/\b(?:if|unless|maybe|later|don'?t|do not|not yet|hold off|instead of)\b/.test(body)) {
    return "review";
  }

  const words = body.replace(/^(?:let'?s|please)\s+/, "");
  if (/^move on to\s+\S/.test(words)) return "direction";
  if (/^(?:start|finish|build|implement|update|change|fix|test|verify|create|add|remove|revise|check|continue|capture|use)\s+\S/.test(words)) {
    return "direction";
  }
  return "review";
}
