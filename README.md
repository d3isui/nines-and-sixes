# Nines & Sixes

A letters-and-numbers game against the clock, inspired by TV quiz rounds. Runs in any browser, phone or desktop. No install, no build step.

**Play:** https://d3isui.github.io/nines-and-sixes/

## How to play

**Letters.** Pick nine tiles one at a time (consonant or vowel, 3 to 5 vowels), or deal all nine at once. Spell the longest word you can before time runs out. One point per letter; a nine-letter word scores 18. Words need at least 3 letters. On a keyboard you can type letters, use Backspace, and press Enter to lock in.

**Numbers.** Choose how many large numbers (25, 50, 75, 100) to take; the rest are 1 to 10. Reach the random three-digit target with + − × ÷, keeping every result a whole number above zero. Exact scores 10, within 5 scores 7, within 10 scores 5.

**Opponents.** The opponent slider runs from Solo to level 10. Lower levels miss longer and rarer words and juggle fewer numbers at once; level 10 always finds the best answer. Against a bot, only the better answer scores, and a tie scores for both.

The clock is adjustable from 10 to 120 seconds.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page: layout, styles and UI |
| `engine.js` | Game logic with no DOM: tile decks, word finder, numbers solver, bot behaviour. Also runs under Node. |
| `words.json` | The dictionary: nine strings of space-separated words, from most common (tier 0) to rare (tier 8) |
| `tools/build_words.js` | Rebuilds `words.json` from the two npm word lists below |

To rebuild the dictionary:

```sh
npm install wordlist-english an-array-of-english-words
node tools/build_words.js
```

To run locally, serve the folder (the page fetches `words.json`, so opening the file directly won't work):

```sh
python3 -m http.server
```

## Credits

The dictionary combines two word lists:

- **SCOWL** by Kevin Atkinson, via the [`wordlist-english`](https://www.npmjs.com/package/wordlist-english) package. See `SCOWL-COPYRIGHT.txt`.
- [`an-array-of-english-words`](https://www.npmjs.com/package/an-array-of-english-words) by Zeke Sikelianos, MIT licence. See `AN-ARRAY-OF-ENGLISH-WORDS-LICENSE.txt`.

Fonts are Barlow and Barlow Condensed from Google Fonts.

This is a fan-made game and is not affiliated with any TV programme.
