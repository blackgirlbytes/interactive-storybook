import { wordList } from "@/lib/text/words";

const words = (s: string) => wordList(s.toLowerCase());

/**
 * Speakers can leak narration back into the microphone even with echo
 * cancellation on, so a transcript made mostly of words the app just spoke is
 * treated as echo rather than the child talking.
 */
export function isLikelyEcho(transcript: string, recentlySpoken: string): boolean {
  const heard = words(transcript);
  if (heard.length === 0) return true;
  const spoken = new Set(words(recentlySpoken));
  if (spoken.size === 0) return false;
  const overlap = heard.filter((w) => spoken.has(w)).length / heard.length;
  return heard.length >= 2 ? overlap >= 0.75 : overlap === 1;
}

/** Leaked narration can be transcribed slightly after the speaker goes quiet. */
const ECHO_TAIL_MS = 1500;
/** Children often answer with a few of the story's own words; a longer run right after a line is more likely echo. */
const ECHO_TAIL_WORDS = 4;

export interface HeardTurn {
  duringNarration: boolean;
  /** Milliseconds between the end of the last narrated line and the first words of this turn. */
  sinceNarration: number;
}

/**
 * Matching words only suggest echo if the turn started while the story was speaking, or just after.
 * "The tortoise!" is a real answer to "Who will win, the tortoise or the hare?"
 */
export function isEcho(transcript: string, recentlySpoken: string, turn: HeardTurn, final: boolean): boolean {
  if (!isLikelyEcho(transcript, recentlySpoken)) return false;
  if (turn.duringNarration) return true;
  const heard = words(transcript).length;
  return heard === 0 || (turn.sinceNarration < ECHO_TAIL_MS && (!final || heard >= ECHO_TAIL_WORDS));
}
