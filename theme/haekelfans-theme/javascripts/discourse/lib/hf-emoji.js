import { replacements } from "pretty-text/emoji/data";

let byName = null;

// Discourse kent alleen de omzetting teken → naam ("😃" → "smiley",
// "👋🏻" → "waving_hand:t2"). Hier omgedraaid, bij eerste gebruik.
// Geeft null voor eigen (custom) emoji van het forum: die hebben geen teken.
export function hfEmojiChar(name) {
  if (!byName) {
    byName = new Map();
    for (const [char, emojiName] of Object.entries(replacements)) {
      if (!byName.has(emojiName)) {
        byName.set(emojiName, char);
      }
    }
  }
  const char = byName.get(name);
  if (!char) {
    return null;
  }
  // Oudere tekens als ❤ en ☺ tonen zonder variatieteken U+FE0F als
  // zwart-wit tekstsymbool. Discourse haalt U+FE0F bij het opslaan weg.
  const codePoints = [...char];
  if (codePoints.length === 1 && codePoints[0].codePointAt(0) < 0x1f000) {
    return `${char}\ufe0f`;
  }
  return char;
}
