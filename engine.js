/* Nines & Sixes — game logic (no DOM). Loaded by index.html; also runs in Node for tests. */
(function (root) {
  'use strict';

  // ---------- letters ----------
  var VOWEL_FREQ = { A: 15, E: 21, I: 13, O: 13, U: 5 };
  var CONS_FREQ = { B: 2, C: 3, D: 6, F: 2, G: 3, H: 2, J: 1, K: 1, L: 5, M: 4, N: 8, P: 4, Q: 1, R: 9, S: 9, T: 9, V: 1, W: 1, X: 1, Y: 1, Z: 1 };

  function shuffle(a, rnd) {
    rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function deck(freq, rnd) {
    var d = [];
    for (var k in freq) for (var i = 0; i < freq[k]; i++) d.push(k);
    return shuffle(d, rnd);
  }
  function makeDecks(rnd) { return { v: deck(VOWEL_FREQ, rnd), c: deck(CONS_FREQ, rnd) }; }

  var WORDS = [];            // all words, lowercase
  var TIERS = null;          // Uint8Array, 0 = everyday … 8 = rare
  var TIER_OF = new Map();
  var RARE = 8;

  function loadWords(tierStrings) {
    WORDS = []; TIER_OF = new Map();
    var t = [];
    for (var i = 0; i < tierStrings.length; i++) {
      var list = tierStrings[i].split(' ');
      for (var j = 0; j < list.length; j++) {
        if (!list[j]) continue;
        WORDS.push(list[j]); t.push(i); TIER_OF.set(list[j], i);
      }
    }
    TIERS = Uint8Array.from(t);
    return WORDS.length;
  }
  function isWord(w) { return TIER_OF.has(String(w).toLowerCase()); }
  function tierOf(w) { var t = TIER_OF.get(String(w).toLowerCase()); return t === undefined ? -1 : t; }

  // Every dictionary word that can be made from the letters. Longest first, commonest first within a length.
  function findWords(letters) {
    var cnt = new Int8Array(26), i, n = letters.length;
    for (i = 0; i < n; i++) cnt[letters[i].toLowerCase().charCodeAt(0) - 97]++;
    var out = [];
    for (var k = 0; k < WORDS.length; k++) {
      var w = WORDS[k], L = w.length;
      if (L > n) continue;
      var ok = true, c;
      for (i = 0; i < L; i++) {
        c = w.charCodeAt(i) - 97;
        if (--cnt[c] < 0) { ok = false; i++; break; }
      }
      for (var b = 0; b < i; b++) cnt[w.charCodeAt(b) - 97]++;
      if (ok) out.push({ w: w, t: TIERS[k] });
    }
    out.sort(function (a, b) { return b.w.length - a.w.length || a.t - b.t || (a.w < b.w ? -1 : 1); });
    return out;
  }
  function canMake(word, letters) {
    var pool = Array.from(letters, function (x) { return x.toLowerCase(); });
    for (var i = 0; i < word.length; i++) {
      var at = pool.indexOf(word[i].toLowerCase());
      if (at < 0) return false;
      pool.splice(at, 1);
    }
    return true;
  }
  function scoreLetters(len) { return len >= 9 ? 18 : len; }

  // Bot: each makeable word is "spotted" with a probability that falls with length and rarity
  // and rises with level. The bot declares the longest word it spotted. Level 10 never misses.
  function botLetters(found, level, rnd) {
    rnd = rnd || Math.random;
    if (!found.length) return null;
    if (level >= 10) return found[0];
    var ability = 1.8 + 0.72 * level, best = null;
    for (var i = 0; i < found.length; i++) {
      var f = found[i];
      if (f.t >= RARE) continue;
      var hard = f.w.length + 0.3 * f.t;
      var p = 1 / (1 + Math.exp(2.0 * (hard - ability)));
      if (rnd() < p) {
        if (!best || f.w.length > best.w.length || (f.w.length === best.w.length && f.t < best.t)) best = f;
      }
    }
    if (!best) {
      // fall back to the plainest short word on the board
      for (var j = found.length - 1; j >= 0; j--) {
        if (found[j].t < RARE && (!best || found[j].t < best.t)) best = found[j];
        if (best && found[j].w.length > 3) break;
      }
    }
    return best;
  }

  // ---------- numbers ----------
  var LARGE = [25, 50, 75, 100];
  function dealNumbers(nLarge, rnd) {
    var big = shuffle(LARGE.slice(), rnd).slice(0, nLarge).sort(function (a, b) { return b - a; });
    var small = [];
    for (var i = 1; i <= 10; i++) small.push(i, i);
    small = shuffle(small, rnd).slice(0, 6 - nLarge);
    return big.concat(small);
  }
  function randomTarget(rnd) { return 100 + Math.floor((rnd || Math.random)() * 900); }
  function scoreNumbers(diff) { return diff === 0 ? 10 : diff <= 5 ? 7 : diff <= 10 ? 5 : 0; }

  // Legal step? Whole positive results only.
  function applyOp(a, op, b) {
    if (op === '+') return { v: a + b };
    if (op === '×') return { v: a * b };
    if (op === '−') return a - b > 0 ? { v: a - b } : { err: a === b ? 'That leaves zero.' : 'That goes below zero.' };
    if (op === '÷') return b !== 0 && a % b === 0 ? { v: a / b } : { err: a + ' ÷ ' + b + ' is not a whole number.' };
    return { err: 'Unknown operator.' };
  }

  // Exhaustive search. Returns upTo[k] = closest result using at most k of the six numbers (k = 1..6).
  function solveNumbers(nums, target) {
    var best = [null, null, null, null, null, null, null];
    function consider(it) {
      var d = it.v > target ? it.v - target : target - it.v, b = best[it.n];
      if (!b || d < b.d) best[it.n] = { d: d, it: it };
    }
    var start = nums.map(function (v) { return { v: v, n: 1, a: null, b: null, op: '' }; });
    start.forEach(consider);
    function rec(list) {
      var len = list.length;
      for (var i = 0; i < len - 1; i++) {
        for (var j = i + 1; j < len; j++) {
          var hi = list[i], lo = list[j];
          if (hi.v < lo.v) { var t = hi; hi = lo; lo = t; }
          var rest = [];
          for (var k = 0; k < len; k++) if (k !== i && k !== j) rest.push(list[k]);
          var n = hi.n + lo.n, slot = rest.length, it;
          it = { v: hi.v + lo.v, n: n, a: hi, b: lo, op: '+' };
          consider(it); if (slot) { rest[slot] = it; rec(rest); }
          if (lo.v !== 1) {
            it = { v: hi.v * lo.v, n: n, a: hi, b: lo, op: '×' };
            consider(it); if (slot) { rest[slot] = it; rec(rest); }
            if (hi.v % lo.v === 0 && hi.v / lo.v !== lo.v) {
              it = { v: hi.v / lo.v, n: n, a: hi, b: lo, op: '÷' };
              consider(it); if (slot) { rest[slot] = it; rec(rest); }
            }
          }
          if (hi.v > lo.v && hi.v - lo.v !== lo.v) {
            it = { v: hi.v - lo.v, n: n, a: hi, b: lo, op: '−' };
            consider(it); if (slot) { rest[slot] = it; rec(rest); }
          }
          rest.length = slot;
        }
      }
    }
    rec(start);
    function steps(it, out) {
      if (!it.a) return out;
      steps(it.a, out); steps(it.b, out);
      out.push(it.a.v + ' ' + it.op + ' ' + it.b.v + ' = ' + it.v);
      return out;
    }
    var upTo = [null], run = null;
    for (var k = 1; k <= 6; k++) {
      if (best[k] && (!run || best[k].d < run.d)) run = { d: best[k].d, v: best[k].it.v, n: k, steps: steps(best[k].it, []) };
      upTo[k] = run;
    }
    return { target: target, upTo: upTo, best: upTo[6] };
  }

  // Bot: a weaker bot juggles fewer numbers at once, and sometimes settles early.
  function botNumbers(sol, level, rnd) {
    rnd = rnd || Math.random;
    if (level >= 10) return sol.best;
    var s = (level - 1) / 9;
    var k = Math.round(2.2 + 3.6 * s + (rnd() * 2 - 1) * 0.9);
    k = Math.max(1, Math.min(6, k));
    if (k > 2 && rnd() < 0.3 * (1 - s)) k--;
    return sol.upTo[k];
  }

  var LEVELS = ['Solo', 'Rookie', 'Novice', 'Casual', 'Steady', 'Sharp', 'Clever', 'Expert', 'Master', 'Champion', 'Flawless'];

  var api = {
    shuffle: shuffle, makeDecks: makeDecks, loadWords: loadWords, isWord: isWord, tierOf: tierOf,
    findWords: findWords, canMake: canMake, scoreLetters: scoreLetters, botLetters: botLetters,
    dealNumbers: dealNumbers, randomTarget: randomTarget, scoreNumbers: scoreNumbers, applyOp: applyOp,
    solveNumbers: solveNumbers, botNumbers: botNumbers, LEVELS: LEVELS, RARE: RARE
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : this);
