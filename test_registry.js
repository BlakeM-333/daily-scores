"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),R=require("./docs/league-registry");
assert.equal(R.characters.length,5);
const aliases=R.characters.flatMap(c=>[c.name,...c.aliases].map(n=>n.toLowerCase()));
assert.equal(new Set(aliases).size,aliases.length);
assert.equal(R.character("LukeBearLord").id,"bigturkey18");
assert.equal(R.characterArt("GOD","podium"),"assets/characters/God-podium.png");
assert.equal(R.characterArt("unknown","podium"),null);
assert.equal(R.characterArt("God","constructor"),null);
assert.equal(R.character("unknown").role,"Adventurer");
for(const c of R.characters)for(const file of Object.values(c.poses))assert.ok(fs.existsSync("docs/"+file),file);
for(const k of Object.keys(R.games)){const g=R.game(k);if(g.icon)assert.ok(fs.existsSync("docs/"+g.icon),g.icon);if(g.url)assert.equal(new URL(g.url).protocol,"https:");}
assert.ok(fs.existsSync("docs/assets/environment/game-fallback.svg"));
const roster=JSON.parse(fs.readFileSync("docs/data.json","utf8")).games;
assert.equal(R.audit(roster).length,Object.keys(roster).length);
assert.deepEqual(R.gameKeys({wordle:"Wordle"},["wordle","future_game"]),["wordle","future_game"]);
assert.deepEqual(R.game("constructor"),{key:"constructor",label:"constructor",icon:null,url:null,registered:false});
assert.deepEqual(R.audit({future_game:"Future Game"})[0].missing,["metadata","artwork","play link"]);
assert.equal(R.game("connections").icon,"assets/environment/connections.png");
assert.ok(R.audit(roster).every(g=>g.missing.length===0),"All currently published games must have custom artwork and links");
const crypto=require("node:crypto");
for(const [k,hash] of Object.entries({strands:"3a319b96d4a18e5753c647a7f5a0c18398f9f69c7a6909b8ccaf2e9bb2878921",connections:"608d3e46c84c7cd34478f58010ceb622e57b44532c3a2a919681b9e703d1d007",nyt_mini:"9a0981dc98068af2e4c464f13194ddb7d92ca3582ea20261904281ccfd0e7933"})){const buf=fs.readFileSync("docs/"+R.game(k).icon);assert.equal(crypto.createHash("sha256").update(buf).digest("hex"),hash);assert.equal(buf.readUInt32BE(16),64);assert.equal(buf.readUInt32BE(20),64);}
assert.equal(R.game("nyt_mini").url,"https://www.nytimes.com/crosswords/game/mini");
console.log("Registry aliases, original assets, game discovery, link metadata and fallback tests passed");
