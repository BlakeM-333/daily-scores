const {test,expect}=require('@playwright/test');
const {mount,today,yesterday,key}=require('./fixture');
let env;
test.afterEach(async({page},info)=>{
 if(env){expect(env.errors).toEqual([]);expect(env.blocked.filter(s=>s.includes('supabase.co')||s.includes('discord.com'))).toEqual([]);}
 if(info.status===info.expectedStatus&&/quest filters|score breakdown/.test(info.title))await page.screenshot({path:info.outputPath('accepted.png'),fullPage:true});
});
test('quest filters, completion, placement, progress and zero-point submissions',async({page})=>{
 env=await mount(page);
 await expect(page.locator('#quest-summary')).toHaveText('6 completed · 4 remaining');
 await expect(page.locator('#quest-log')).toBeVisible();
 await page.locator('#quest-log summary').click();
 await expect(page.locator('.quest-game')).toHaveCount(4);
 await expect(page.locator('.quest-progress')).toHaveJSProperty('value',6);
 await expect(page.locator('.quest-progress')).toHaveJSProperty('max',10);
 await expect(page.locator('.quest-player')).toContainText('DattBoxx');
 await page.getByRole('button',{name:'All games',exact:true}).click();
 await expect(page.locator('.quest-game')).toHaveCount(10);
 await page.getByRole('button',{name:'Completed',exact:true}).click();
 await expect(page.locator('.quest-game.quest-done')).toHaveCount(6);
 await expect(page.locator('.quest-game').filter({hasText:'Draw the Plot'})).toContainText('Submitted');
 await expect(page.locator('.quest-roll')).toContainText('Available');
 await page.locator('#quest-log summary').click();
 await expect(page.locator('#quest-body')).not.toBeVisible();
});
test('score breakdown reconciles, excludes extras, preserves profile interaction',async({page})=>{
 env=await mount(page);
 const button=page.getByRole('button',{name:'Score breakdown for DattBoxx',exact:true});
 await button.click();
 const panel=page.locator('.quest-standing').filter({has:button}).locator('.breakdown-panel');
 await expect(panel.locator('.breakdown-game.counted')).toHaveCount(4);
 await expect(panel.locator('.breakdown-game.excluded')).toHaveCount(2);
 await expect(panel.locator('.breakdown-total')).toContainText('10 pts');
 await expect(panel.locator('.breakdown-game').filter({hasText:'MapTap'})).toContainText('#2');
 await expect(page.locator('#profile-dialog')).not.toBeVisible();
 await page.locator('#standings .standing-row').filter({hasText:'DattBoxx'}).click();
 await expect(page.locator('#profile-dialog')).toBeVisible();
 await expect(page.locator('#profile-name')).toHaveText('DattBoxx');
 await page.locator('#profile-close').click();
 await expect(page.locator('#profile-dialog')).not.toBeVisible();
 await button.click();
 await expect(panel).not.toBeVisible();
 await page.getByRole('button',{name:'Score breakdown for God'}).click();
 await expect(page.locator('.breakdown-panel:visible .breakdown-total')).toContainText('3 pts');
});
test('historical and all-time navigation retains daily details only where appropriate',async({page})=>{
 env=await mount(page);
 await page.locator('[data-view=yesterday]').click();
 await expect(page.locator('#quest-log')).toBeHidden();
 await expect(page.locator('#daily-roll-action')).toBeHidden();
 await page.getByRole('button',{name:'Score breakdown for DattBoxx'}).click();
 await expect(page.locator('.breakdown-panel:visible')).toContainText('10 pts');
 await page.locator('[data-view=all]').click();
 await expect(page.locator('#quest-log')).toBeHidden();
 await expect(page.locator('.breakdown-toggle')).toHaveCount(0);
 await expect(page.locator('#standings')).toContainText('20');
 await page.locator('[data-view=today]').click();
 await expect(page.locator('#quest-log')).toBeVisible();
});
test('signed out and synthetic sign-in/sign-out update quest identity',async({page})=>{
 env=await mount(page,{signed:false});
 await expect(page.locator('#quest-summary')).toContainText('Sign in');
 await page.locator('#roll-login').click();
 await expect(page.locator('#quest-summary')).toHaveText('6 completed · 4 remaining');
 await page.locator('#roll-menu summary').click();
 await page.locator('#roll-logout').click();
 await expect(page.locator('#quest-summary')).toContainText('Sign in');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
});
test('daily roll records once in memory, replay and practice do not submit',async({page})=>{
 env=await mount(page);
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 await page.locator('#roll-submit').click();
 await page.locator('#dice-go').click();
 await expect(page.locator('#dice-number')).toHaveText('318');
 await expect(page.locator('#roll-replay')).toContainText('318');
 await page.locator('#dice-close').click();
 await page.locator('#quest-log summary').click();
 await expect(page.locator('.quest-roll')).toContainText('318 / 420');
 await page.locator('#roll-replay').click();
 await page.locator('#dice-go').click();
 await expect(page.locator('#dice-number')).toHaveText('318');
 await page.locator('#dice-tools summary').click();
 await page.locator('#dice-max').click();
 await expect(page.locator('#dice-number')).toHaveText('420');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(1);
});
test('viewport fit and real character asset presence',async({page})=>{
 env=await mount(page);
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 await page.locator('#quest-log summary').click();
 await page.getByRole('button',{name:'Score breakdown for DattBoxx'}).click();
 const fit=await page.evaluate(()=>{const w=document.documentElement.clientWidth;return [...document.querySelectorAll('#quest-log,.quest-game,.breakdown-top,.breakdown-panel:not([hidden]),.breakdown-game')].every(el=>{const r=el.getBoundingClientRect();return r.width===0||r.left>=-1&&r.right<=w+1;});});
 expect(fit).toBe(true);
 await expect(page.locator('#podium .champion-art').first()).toBeVisible();
 expect(await page.locator('#podium .champion-art').first().evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
});
test('backend outage leaves score breakdown available and clears unverified identity',async({page})=>{
 env=await mount(page);
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 await page.evaluate(()=>{window.__qa.fail=true;});
 await page.locator('#roll-menu summary').click();
 await page.locator('#roll-refresh').click();
 await expect(page.locator('#roll-status')).toContainText('unavailable');
 await expect(page.locator('#quest-summary')).toContainText('Sign in');
 await page.getByRole('button',{name:'Score breakdown for DattBoxx'}).click();
 await expect(page.locator('.breakdown-panel:visible')).toContainText('10 pts');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
});

test('earned awards only, identity changes and other profiles',async({page})=>{
 env=await mount(page,{saved:420});
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 await expect(page.locator('#roll-replay')).toContainText('420');
 await page.locator('#standings .standing-row').filter({hasText:'DattBoxx'}).click();
 await page.getByRole('tab',{name:'Awards',exact:true}).click();
 const root=page.locator('#profile-achievements');
 
 await expect(root.locator('[data-achievement="first-adventure"]')).toHaveClass(/earned/);
 await expect(root.locator('[data-achievement="blaze-of-glory"]')).toHaveClass(/earned/);
 await expect(root.locator('[data-achievement="natural-disaster"],[data-achievement="century-club"],progress,.achievement-filters,.locked')).toHaveCount(0);
 await expect(root).not.toContainText('Natural Disaster');
 await expect(page.locator('#profile-awards-summary progress')).toHaveCount(0);
 await page.evaluate(()=>setQuestIdentity(null));
 await expect(root.locator('.achievement-tile')).toHaveCount(0);
 await expect(root).toContainText('Sign in');
 await page.evaluate(key=>setQuestIdentity(key,'DattBoxx',420,'2026-12-13'),key);
 await expect(root.locator('.achievement-tile').first()).toBeVisible();
 await page.locator('#profile-close').click();
 await page.locator('#standings .standing-row').filter({hasText:/^.*God/}).first().click();
 await page.getByRole('tab',{name:'Awards',exact:true}).click();
 await expect(root.locator('.achievement-tile')).toHaveCount(0);
 await expect(root).toContainText('Only this player');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
 await page.screenshot({path:test.info().outputPath('achievements.png'),fullPage:true});
});

test('profile tabs isolate content, support keyboard, stay sticky and reset on reopen',async({page})=>{
 env=await mount(page,{saved:420});
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 await page.locator('#standings .standing-row').filter({hasText:'DattBoxx'}).click();
 const dialog=page.locator('#profile-dialog'),tabs=dialog.getByRole('tablist');
 await expect(tabs.getByRole('tab',{name:'Overview'})).toHaveAttribute('aria-selected','true');
 await expect(dialog.locator('#profile-stats')).toBeVisible();
 await expect(dialog.locator('#profile-achievements')).toBeHidden();
 await expect(dialog.locator('#profile-chart')).toBeHidden();
 await expect(dialog.locator('#profile-games')).toBeHidden();
 await expect(dialog.locator('#profile-awards-count')).toHaveText(/^\d+ unlocked$/);
 await dialog.locator('#profile-awards-summary').click();
 await expect(tabs.getByRole('tab',{name:'Awards'})).toHaveAttribute('aria-selected','true');
 await expect(dialog.locator('#profile-achievements')).toBeVisible();
 await expect(dialog.locator('#profile-stats')).toBeHidden();
 // The earned-only collection may fit without scrolling. Simulate a long collection.
 await dialog.locator('#profile-achievements').evaluate(root=>{
  const grid=root.querySelector('.achievement-grid');
  if(!grid)throw Error('Expected an earned award');
  while(root.scrollHeight<window.innerHeight*2 && root.children.length<60)root.append(grid.cloneNode(true));
 });
 const initial=await tabs.boundingBox();
 await dialog.evaluate(el=>{el.scrollTop=el.scrollHeight;});
 await expect.poll(()=>dialog.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 const scrolled=await tabs.boundingBox();
 expect(Math.abs(initial.y-scrolled.y)).toBeLessThan(3);
 await expect(dialog.locator('#profile-close')).toBeInViewport();
 await tabs.getByRole('tab',{name:'History'}).click();
 await expect(dialog.locator('#profile-chart svg')).toBeVisible();
 await dialog.locator('#profile-range').selectOption('7');
 await dialog.locator('#profile-metric').selectOption('cumulative');
 await expect(dialog.locator('#profile-chart svg')).toHaveAttribute('aria-label',/Cumulative/);
 await expect(dialog.locator('#profile-achievements')).toBeHidden();
 await tabs.getByRole('tab',{name:'History'}).focus();
 await page.keyboard.press('ArrowLeft');
 await expect(tabs.getByRole('tab',{name:'Games'})).toHaveAttribute('aria-selected','true');
 await expect(dialog.locator('#profile-games')).toBeVisible();
 await dialog.locator('#profile-games summary').first().click();
 await expect(dialog.locator('#profile-games details[open]')).toHaveCount(1);
 await dialog.locator('#profile-close').click();
 await page.locator('#standings .standing-row').filter({hasText:'God'}).click();
 await expect(dialog.locator('#profile-name')).toHaveText('God');
 await expect(tabs.getByRole('tab',{name:'Overview'})).toHaveAttribute('aria-selected','true');
 await expect(dialog.locator('#profile-games details[open]')).toHaveCount(0);
 await expect(dialog.locator('#profile-range')).toHaveValue('30');
 await expect(dialog.locator('#profile-metric')).toHaveValue('daily');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
 await page.screenshot({path:test.info().outputPath('profile-overview.png'),fullPage:true});
});

test('Living World time transitions, seasonal events and reduced motion',async({page})=>{
 env=await mount(page);
 await expect(page.locator('.page-shell')).toHaveAttribute('data-world-period','daytime');
 await expect(page.locator('#world-event')).toHaveText('Winter Festival');
 await expect(page.locator('#world-particles .world-particle')).toHaveCount(18);
 await page.clock.setSystemTime(new Date('2026-12-14T02:00:00Z'));
 await page.clock.runFor(15000);
 await expect(page.locator('.page-shell')).toHaveAttribute('data-world-period','night');
 await expect(page.locator('#world-period')).toHaveText('Night');
 await page.clock.setSystemTime(new Date('2027-01-06T14:00:00Z'));
 await page.clock.runFor(15000);
 await expect(page.locator('.page-shell')).toHaveAttribute('data-world-period','morning');
 await expect(page.locator('#world-event')).toBeHidden();
 await expect(page.locator('#world-particles .world-particle')).toHaveCount(0);
 await page.clock.setSystemTime(new Date('2027-10-15T23:00:00Z'));
 await page.clock.runFor(15000);
 await expect(page.locator('.page-shell')).toHaveAttribute('data-world-period','sunset');
 await expect(page.locator('#world-event')).toHaveText("Hallow's Eve");
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await page.locator('.world-particle').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
});
test('Living World provisional leaders, tied winners, archival recognition and no repeated burst',async({page})=>{
 env=await mount(page);
 await expect(page.locator('#world-champion-status')).toHaveText('Provisional daily leader');
 await expect(page.locator('#podium .world-leader')).toHaveCount(1);
 await expect(page.locator('#world-defender')).toContainText('DattBoxx');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>{state.data.days[state.data.today].overall[1].points=10;state.data.days[state.data.today].overall[1].place=1;render();});
 await expect(page.locator('#world-champion-status')).toHaveText('Shared provisional lead');
 await expect(page.locator('#podium .world-leader')).toHaveCount(2);
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(32);
 await page.clock.runFor(2200);
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(0);
 await page.evaluate(()=>render());
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(0);
 await page.locator('[data-view=yesterday]').click();
 await expect(page.locator('#world-champion-status')).toHaveText('Finalized daily champion');
 await expect(page.locator('#world-defender')).toBeHidden();
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(0);
 await page.locator('[data-view=today]').click();
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(0);
 await page.locator('[data-view=all]').click();
 await expect(page.locator('#world-champion-status')).toBeHidden();
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
 await page.screenshot({path:test.info().outputPath('living-world.png'),fullPage:true});
});

test('Living World approved artwork renders in every scene and dev replay is cosmetic',async({page},info)=>{
 env=await mount(page);
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 const shell=page.locator('.page-shell'),controls=page.locator('#world-preview');
 await expect(controls).toBeVisible();
 await controls.locator('summary').click();
 const mobile=info.project.name==='mobile',suffix=mobile?'-mobile':'';
 const standings=await page.locator('#standings').innerText();
 const data=await page.evaluate(()=>JSON.stringify(state.data));
 for(const scene of ['morning','daytime','sunset','night','winter']){
  await controls.locator('select').selectOption(scene);
  await expect(shell).toHaveAttribute('data-world-scene',scene);
  const expected='assets/environment/living-world/'+scene+suffix+'.webp';
  const background=await shell.evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
  expect(background).toContain(expected);
  const dimensions=await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight]},expected);
  expect(dimensions).toEqual(mobile?[640,800]:[1439,810]);
  await expect(page.locator('#podium .world-crown')).toHaveCount(1);
  await expect(page.locator('#podium .champion-art').first()).toBeVisible();
  await page.screenshot({path:info.outputPath('world-'+scene+'.png'),fullPage:true,animations:'disabled'});
 }
 await controls.locator('select').selectOption('auto');
 await expect(shell).toHaveAttribute('data-world-scene','winter');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await controls.locator('#world-preview-replay').click();
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(32);
 await page.screenshot({path:info.outputPath('champion-celebration.png'),fullPage:true});
 await page.clock.runFor(2200);
 await expect(page.locator('#world-burst .world-spark')).toHaveCount(0);
 expect(await page.locator('#standings').innerText()).toBe(standings);
 expect(await page.evaluate(()=>JSON.stringify(state.data))).toBe(data);
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
});

test('central registries discover new games, preserve score totals and provide consistent fallback artwork',async({page})=>{
 env=await mount(page);
 await expect(page.locator('#quest-summary')).toContainText('6 completed');
 await page.evaluate(()=>{
  state.data.games.nyt_midi='NYT Midi';state.data.games.geoguessr='GeoGuessr';state.data.games.connections='Connections';state.data.games.nyt_mini='NYT Mini';state.data.games.future_game='Future Game';
  const day=state.data.days[state.data.today],row=day.overall[0];
  for(const game of ['connections','nyt_mini','future_game'])day.games[game]=[{name:row.name,profile_key:row.profile_key,place:1,points:0,score:'Test'}];
  row.games+=3;render();
 });
 await expect(page.locator('#games .game-item').filter({hasText:'Future Game'}).locator('img')).toHaveAttribute('src','assets/environment/game-fallback.svg');
 await page.locator('#quest-log summary').click();
 await page.getByRole('button',{name:'All games',exact:true}).click();
 const quest=page.locator('.quest-game').filter({hasText:'Connections'});
 await expect(quest.locator('img')).toHaveAttribute('src','assets/environment/connections.png');
 await expect(quest.locator('a')).toHaveAttribute('href','https://www.nytimes.com/games/connections');
 const audit=await page.evaluate(async()=>{const games=LeagueRegistry.audit(state.data.games);return Promise.all(games.filter(g=>g.registered).map(async g=>{const img=new Image();img.src=g.icon;await img.decode();return {key:g.key,loaded:img.naturalWidth>0,link:new URL(g.url).protocol==='https:'};}));});
 expect(audit).toHaveLength(14);expect(audit.every(g=>g.loaded&&g.link)).toBe(true);
 await page.getByRole('button',{name:'Score breakdown for DattBoxx'}).click();
 await expect(page.locator('.breakdown-panel:visible .breakdown-total')).toContainText('10 pts');
 await expect(page.locator('.breakdown-panel:visible .breakdown-game').filter({hasText:'Future Game'}).locator('img')).toHaveAttribute('src','assets/environment/game-fallback.svg');
 await page.locator('#standings .standing-row').filter({hasText:'DattBoxx'}).click();
 await page.getByRole('tab',{name:'Games',exact:true}).click();
 await expect(page.locator('#profile-games .profile-game').filter({hasText:'Future Game'}).locator('img')).toHaveAttribute('src','assets/environment/game-fallback.svg');
 await page.locator('#profile-close').click();
 await page.locator('#registry-audit summary').click();
 await expect(page.locator('.registry-audit-row').filter({hasText:'Future Game'})).toContainText('metadata · artwork · play link');
 expect(await page.evaluate(()=>LeagueRegistry.characterArt('LukeBearLord','podium'))).toBe('assets/characters/BigTurkey18-podium.png');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
 await page.screenshot({path:test.info().outputPath('registry-audit.png'),fullPage:true});
});

test('Fortune boards, profile records and incomplete feed',async({page})=>{
 env=await mount(page,{signed:false});
 await page.evaluate(({key,today})=>{
  window.__qa.fortune={count:3,rows:[
   {profile_key:key,game_date:today,value:420,sequence:1},
   {profile_key:'b'.repeat(24),game_date:today,value:420,sequence:2},
   {profile_key:key,game_date:'2026-12-01',value:1,sequence:1}]};
 },{key,today});
 await page.locator('#fortune summary').click();
 const rows=page.locator('.fortune-row');
 await expect(rows).toHaveCount(3);
 await expect(rows.first()).toContainText('God');
 for(const [id,count,first] of [['bottom',3,'DattBoxx'],['highs',2,'God'],['lows',2,'DattBoxx'],['top',3,'God']]){
  await page.locator('[data-board="'+id+'"]').click();
  await expect(rows).toHaveCount(count);
  await expect(rows.first()).toContainText(first);
 }
 expect(await page.locator('#fortune').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await page.locator('#standings .standing-row').filter({hasText:'DattBoxx'}).click();
 await expect(page.locator('#fortune-profile')).toContainText('210.5');
 await page.locator('#profile-close').click();
 await page.evaluate(()=>window.__qa.fortune.count++);
 await page.locator('#fortune-refresh').click();
 await expect(rows).toHaveCount(0);
 await expect(page.locator('#fortune-status')).toContainText('incomplete');
 expect(await page.evaluate(()=>window.__qa.writes)).toBe(0);
});
