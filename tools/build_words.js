const fs=require('fs');const d='node_modules/wordlist-english/';
const tiers=[10,20,35,40,50,55,60,70];
const seen=new Map();
for(const [ti,t] of tiers.entries()){
  for(const f of fs.readdirSync(d)){
    const m=f.match(/^(english|american|british|canadian|australian)-words-(\d+)\.json$/);
    if(!m||+m[2]!==t)continue;
    for(const w of JSON.parse(fs.readFileSync(d+f))){
      if(!/^[a-z]{3,9}$/.test(w))continue;
      if(!seen.has(w))seen.set(w,ti);
    }
  }
}
const big=require('an-array-of-english-words');
const bigSet=new Set(big);
// drop 3-letter SCOWL entries with no vowel/y that the big list doesn't know (abbreviations)
for(const [w] of seen){ if(w.length<=4 && !bigSet.has(w) && !/[aeiouy]/.test(w)) seen.delete(w); }
let extra=0;
for(const w of big){ if(/^[a-z]{3,9}$/.test(w)&&!seen.has(w)){seen.set(w,8);extra++;} }
const out=[...tiers,99].map(()=>[]);
for(const [w,ti] of seen)out[ti].push(w);
out.forEach(a=>a.sort());
console.log(out.map(a=>a.length).join(' '),'total',seen.size,'extra',extra);
// one array, one record (tier) per line

fs.writeFileSync('words.json','[\n'+out.map(a=>JSON.stringify(a.join(' '))).join(',\n')+'\n]\n');
console.log(fs.statSync('words.json').size);
