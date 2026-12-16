const assert=require("node:assert/strict");
const {rank}=require("./docs/fortune-data.js");
const a="a".repeat(24),b="b".repeat(24);
const roll=(day,value,profile_key=a,sequence=1)=>({game_date:"2026-12-"+String(day).padStart(2,"0"),value,profile_key,sequence});
const run=rows=>rank({rows,count:rows.length});
const rows=[roll(1,1),roll(2,420),roll(3,420),roll(3,420,b,2),roll(4,1),roll(4,1,b,2)];
const r=run(rows);
for(const list of [r.top,r.bottom,r.highs,r.lows])assert.equal(list[0].key,b);
assert.equal(r.highs[1].date,"2026-12-03");
assert.equal(r.lows[1].date,"2026-12-04");
assert.deepEqual(r.stats[a],{count:4,sum:842,average:210.5,high:420,low:1,ones:2,maxes:2,top:4,bottom:4});
assert.equal(r.mean,210.5);
const many=run(Array.from({length:11},(_,i)=>roll(i+1,200)));
for(const list of [many.top,many.bottom]){
 assert.equal(list.length,10);assert.equal(list.at(-1).date,"2026-12-02");
}
assert.equal(many.stats[a].top,10);
assert.equal(run([]).top.length,0);
assert.throws(()=>rank({count:7,rows}));
for(const bad of [roll(1,33),roll(1,1,b),roll(32,1),roll(5,0),roll(6,421),roll(7,7,a,0)])assert.throws(()=>run([...rows,bad]));
console.log("Fortune rankings and integrity checks passed");
