"use strict";
// Each pose has its own attachment points in the original 512px sprite space.
const rig={head:[249,42],back:[250,161],base:"DattBoxx"};
const slots={
 head:["Head","Bare","Royal crown","Flame crown","Jester cap"],
 back:["Back","Original","Crimson mantle","Night wings"],
 aura:["Aura","None","Sunlight","Void","Embers","Rain"],
 pet:["Companion","None","Wisp skull","Ember drake","Storm cloud"]
};
const sets=[
 ["Original",0,0,0,0],["Royal Champion",1,1,1,0],["Cursed Adventurer",0,2,2,1],
 ["Blaze of Glory",2,0,3,2],["Village Idiot",3,0,4,3]
];
const group=(x,y,art,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
const path=(d,fill,stroke="none",w=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const ink="#210f20",gold="#ffbd43",lit="#fff4aa";
function jewel(x,y,c=gold,r=7){
 return group(x,y,path('M0 -8 7 0 0 8 -7 0Z',c,ink,2)+path('M0 -5 0 0 -4 0Z','#fffade'),r/8);
}
function crown(fire){
 const c=fire?'#ff722b':gold, gem=fire?'#fff889':'#f33559';
 return (fire?path('M-34 -8 Q-58 -30 -40 -60 Q-40 -39 -23 -37 L-26 -68 -10 -52 Q2 -58 0 -86 Q33 -55 20 -40 Q34 -42 36 -65 Q51 -26 29 -7Z','#ff4a16','#a32819',4)+path('M-25 -15 -32 -45 -10 -30 5 -63 14 -30 31 -42 23 -13Z','#ffde32'):'')+
 path('M-34 3 -44 -37 -23 -24 -16 -44 -4 -28 7 -51 18 -29 34 -44 30 -21 41 -30 31 0 Q0 -9 -34 3Z','#a6561e',ink,5)+
 path('M-34 -4 -42 -35 -23 -20 -16 -41 -4 -22 7 -48 18 -24 33 -41 28 -17 39 -27 30 -4 Q0 -14 -34 -4Z',c)+
 path('M-32 -14 Q2 -24 32 -15 M-32 -3 Q2 -12 31 -6','none',lit,4)+
 path('M-9 -21 7 -48 10 -24Z',lit)+jewel(6,-13,gem,12)+jewel(-22,-10,gem,6)+jewel(26,-11,gem,5)+[-43,-16,7,34,41].map((x,i)=>jewel(x,[-37,-44,-51,-44,-30][i],lit,5)).join('');
}
function jester(){
 return path('M-35 5 Q-52 -35 -84 -5 Q-77 -63 -22 -43 Q4 -89 24 -49 Q66 -66 79 -13 Q46 -39 30 4Z','#b21f4d',ink,5)+
 path('M-21 -42 Q-7 -81 23 -47 L5 -11 -14 -8Z','#33beae',ink)+path('M20 -39 Q53 -60 73 -22 Q50 -36 30 -10Z','#ff5971')+
 path('M-75 -19 Q-54 -46 -25 -34 L-35 -24Z','#ff7280')+path('M-36 9 -38 -7 Q0 -20 33 -12 L33 2 Q2 -4 -36 9Z',gold,ink,4)+
 jewel(-84,-5,gold,11)+jewel(79,-13,gold,11)+jewel(2,-65,gold,10)+jewel(3,-7,'#24bda9');
}
function wings(){
 const wing=path('M-70 53 Q-77 -77 -235 -148 L-211 -106 -234 -117 -213 -69 -241 -71 -219 -27 -240 -32 -206 16 -230 11 -197 59 -218 57 -175 105 -178 127 -105 91Z','#221942','#130e27',5)+
 path('M-83 8 Q-112 -76 -224 -137 L-200 -101 -224 -110 -197 -67 -229 -65 -204 -29 -223 -23 -174 15 -206 9 -154 58 -184 52 -119 91Z','#8441bd')+
 path('M-95 -4 -216 -126 -155 -75 -208 -98 -141 -26 -206 -53 -129 14 -194 -13 -121 57Z','#462375')+
 path('M-232 -145 Q-139 -101 -92 -27 L-134 -64 -206 -118Z M-225 -67 -173 -46 -207 -50Z M-194 17 -151 34 -178 29Z','#d8a1ff')+
 path('M-99 60 Q-117 -43 -223 -129 Q-148 -36 -146 47 L-124 29 -128 82Z','#35255a','#170f2d',4);
 return wing+'<g transform="scale(-1 1)">'+wing+'</g>';
}
// Fitted to this particular cloak silhouette. The hands stay above the fabric.
function mantle(){
 return path('M210 98 Q129 145 124 243 Q121 300 60 393 L132 367 101 443 174 396 241 213 323 377 439 412 Q378 324 370 218 Q351 104 285 102Z','#891e37',ink,6)+
 path('M198 127 Q144 153 137 251 Q110 353 69 384 L128 344 180 209 120 427 191 344Z M322 140 Q367 179 360 220 L427 402 364 341Z','#e33b41')+
 path('M75 382 138 353 111 432 170 393 M369 371 429 405 397 343','none',gold,5);
}
function collar(){
 return path('M204 95 246 119 241 137 195 146 162 136 181 120Z M270 121 290 98 343 155 316 177 269 139Z','#a52436',ink,4)+
 path('M167 135 196 142 235 134 M276 140 318 171 342 155','none',gold,4)+
 path('M188 119 233 126 206 129Z M287 119 331 155 300 142Z','#fe5b52')+jewel(254,130,gold,18)+jewel(254,130,'#f63647',9);
}
function companion(id){
 if(id===1)return group(407,156,path('M-20 27 Q-69 -8 -26 -46 L-29 -22 Q-6 -45 -7 -76 Q53 -32 38 5 L57 -8 Q47 29 0 45Z','#9941ef')+path('M-25 9 Q-43 -35 0 -36 Q47 -34 29 8 L17 15 13 30 -13 30 -16 17Z','#ebdbff',ink,5)+path('M-24 -13 -6 -7 -12 5 -24 1Z M7 -7 25 -13 22 2 10 6Z M0 2 4 11 -5 11Z M-7 19H-3V30H-7Z M3 19H7V30H3Z','#392045'));
 if(id===2)return group(420,166,path('M-12 11 Q-2 -38 50 -56 L37 -33 56 -36 44 -3 55 -5 26 19Z','#bf3034',ink,5)+path('M-4 2 40 -43 16 -5 45 -22 31 6Z','#fa8837')+path('M-22 -29 -37 -50 -15 -44 -4 -57 0 -37 23 -53 10 -20 -2 -9 Q23 5 14 32 Q47 53 55 17 Q63 70 9 54 L-8 62 -8 48 -26 50 -30 22 -24 6 -52 3 -59 -17 -43 -19Z','#ef5526',ink,5)+path('M-18 0 Q5 23 3 41 L-21 37 -23 20Z M-54 -6 -16 -4 -25 3 -50 0Z M8 -39 32 -69 22 -40Z',gold,ink,2)+path('M-40 -28 -22 -23 -34 -13Z','#fff69e',ink,4)+jewel(55,15,'#ffcd33',9));
 if(id===3)return group(403,130,path('M-51 8 Q-70 -19 -38 -24 Q-18 -65 12 -40 Q43 -43 43 -18 Q77 3 45 14 H-47Z','#8494b7',ink,5)+path('M-48 -18 -32 -21 Q-12 -57 15 -34 Q37 -34 35 -17 Q5 -31 -4 -16Z','#cfddfa')+path('M-13 6 H15 L6 25 H22 L-11 61 -3 34 H-21Z','#ffda4a',ink));
 return '';
}
function renderGear([h,b,a,p]){
 const color=['transparent','#ffd05d','#bb73ff','#ff752b','#8ad7ff'][a];
 const head=[()=>'',()=>crown(false),()=>crown(true),jester][h]();
 const dust=Array.from({length:28},(_,i)=>{
  const x=(i*97)%456+28,y=(i*131)%458+6;
  return `<g class="dust" style="animation-delay:-${i*.17}s">${group(x,y,path(a===4?'M0 0l-6 18h4L5 0Z':a===3?'M-7 0 4 -24 9 -1 0 6Z':'M0 -13 3 -3 10 0 3 3 0 13 -3 3 -10 0 -3 -3Z',i%3?color:'#fff3b9'),.45+(i%5)*.16)}</g>`
 }).join('');
 return `<svg viewBox="0 0 512 512" aria-label="DattBoxx wearing ${[slots.head[h+1],slots.back[b+1],slots.aura[a+1],slots.pet[p+1]].join(', ')}" role="img" class="hero" style="--fx:${color}">
 <ellipse cx="256" cy="489" rx="178" ry="22" fill="#050824" opacity=".65"/>
 ${a?'<g class="particles '+(a===4?'rain':'')+'">'+dust+'</g>':''}
 <g class="actor">${b===2?group(...rig.back,wings()):b===1?mantle():''}
 <image href="assets/characters/${rig.base}-podium.png" width="512" height="512"/>
 ${b===1?collar():''}${group(...rig.head,head)}</g>
 <g class="friend">${companion(p)}</g></svg>`;
}
