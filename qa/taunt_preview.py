"""Run from repository root with Python Playwright and Chromium. No network writes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
from datetime import datetime
from zoneinfo import ZoneInfo
day=datetime.now(ZoneInfo("America/Chicago")).date().isoformat()
data=json.loads(Path("docs/data.json").read_text())
hero='74950f186eaeb0c5110b82d3'
rows=[dict(name=v['name'],profile_key=k,points=15 if k==hero else 14-i,place=1 if k==hero else i+1,games=0,counted=0) for i,(k,v) in enumerate(data['profiles'].items())]
data.update(today=day,days={day:dict(overall=rows,games={})})
# Require a playback case for every registered gesture.
import re
registry=Path("docs/taunts.js").read_text().split("const gestures=new Map([")[1].split("]);")[0]
registered=set(re.findall(r'id:"([^"]+)"',registry))
tested=set()
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--no-sandbox'])
 for width in (320,390,402,1280,375,384,1281,393,430,360,414):
  hero="74950f186eaeb0c5110b82d3"
  for i,row in enumerate(rows):
   row.update(points=15 if row["profile_key"]==hero else 14-i,place=1 if row["profile_key"]==hero else i+1)
  turkey=width in (393,430)
  delivery=width in (384,1281)
  dance=delivery or turkey or width in (360,414)
  combo=width in (430,414,1281)
  effect="delivery" if delivery else "turkey" if turkey else "chicken"
  if dance:
   hero="74950f186eaeb0c5110b82d3" if delivery else "22adae45a088922f9730f7e0" if turkey else "d45242a7ccd6dc47ee58eba1"
   for row in rows:
    row.update(points=15 if row["profile_key"]==hero else 10,place=1 if row["profile_key"]==hero else 2)
  p=b.new_page(viewport=dict(width=width,height=844))
  p.set_default_timeout(3000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def serve(r):
   file=r.request.url.split('?')[0].split('/')[-1] or 'index.html'
   if file=='data.json':return r.fulfill(json=data)
   if file=='roll.js':return r.fulfill(body='',content_type='application/javascript')
   if (Path("docs")/file).is_file():return r.fulfill(path='docs/'+file)
   r.abort()
  p.route('**/*',serve)
  p.goto('https://localhost/')
  p.wait_for_function('state.data!==null')
  p.evaluate("""([key,day,dev])=>{
   setQuestIdentity(key,'DattBoxx',null,day);
   window.calls=0;let events=[];
   Taunts.connect({rpc:async(n,a)=>{
    if(n==='buy_taunt'){
     if(a.p_gesture||events.length||['22adae45a088922f9730f7e0','d45242a7ccd6dc47ee58eba1'].includes(key)){
      calls++;events.push({actor:key,day,cost:Number(a.p_gesture)+Number(!!a.p_speech),target:a.p_target,speech:a.p_speech,gesture:a.p_gesture,sent:day+'T14:00:0'+calls+'Z'})
      return {data:events.slice()}
     }
     if(a.p_gesture||!a.p_speech)throw Error('invalid purchase');calls++;events=[{actor:key,day,cost:1,target:a.p_target,speech:a.p_speech,gesture:a.p_gesture,sent:'2026-12-16T14:00:00Z',first_loss:'2026-12-16T14:01:00Z'}]
    }
    return {data:window.mockLog||events}
   }},dev)
  }""",[hero,day,width!=375])
  def click(s):p.get_by_role('button',name=s,exact=True).click()
  if width in (320,390,1280,402):
   hall=p.locator('#taunt-hall')
   assert not hall.is_visible()
   click('ALL TIME')
   assert hall.is_visible() and not hall.evaluate('e=>e.open')
   fortune=p.locator('#fortune')
   def check_bounds(collapsed):
    f,t=fortune.bounding_box(),hall.bounding_box()
    for dim in (['x','width','height'] if collapsed else ['x','width']):
     assert abs(f[dim]-t[dim])<1,(width,dim,f,t)
   check_bounds(True)
   hall.locator('summary').click()
   p.get_by_text('No taunts sent yet.').wait_for()
   p.evaluate("""key=>{
    const other=Object.keys(state.data.profiles).find(k=>k!==key);
    const event={day:'2020-01-01',target:'all',speech:null,gesture:true};
    window.mockLog=[{...event,actor:key,cost:2},{...event,actor:other,cost:1},
     {...event,actor:other,gesture:false,cost:1}];
    document.dispatchEvent(new Event('visibilitychange'));
   }""",hero)
   p.wait_for_function("document.querySelectorAll('#taunt-ranks .leader').length===2")
   assert p.locator('#taunt-ranks .leader small').all_text_contents()==['1 text · 1 gesture']*2
   assert p.locator('#taunt-ranks b').all_text_contents()[:2]==['2','2']
   check_bounds(False)
   assert hall.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   click('TODAY')
   assert not hall.is_visible()
   p.evaluate("()=>{delete window.mockLog;document.dispatchEvent(new Event('visibilitychange'))}")
  assert p.locator('.taunt-open').bounding_box()['height']>=44
  click('Champion taunts')
  assert p.locator('.taunt-leader').is_visible()
  assert p.locator(".taunt-leader span").inner_text()=="Cost 1 pt"
  assert p.evaluate('document.querySelector(".taunt-modal").scrollWidth<=document.querySelector(".taunt-modal").clientWidth')
  click('Close taunts')
  click('Champion taunts')
  assert not p.get_by_text('Test with sample scores').is_visible()
  if dance:
   kind=p.get_by_label('Taunt',exact=True)
   assert kind.input_value()==''
   if delivery:
    assert not kind.locator('option[value=delivery],option[value=both]').count()
    p.evaluate('()=>{let d=dayData();d.overall=RollView.project(d.overall,new Map());render()}')
    targets=p.evaluate("Array.from(document.querySelectorAll('#podium .champion-figure'),f=>f.dataset.actor)")
    victim=targets[-1 if combo else 0]
    assert victim!=hero
    p.get_by_label('Target',exact=True).select_option(victim)
    assert kind.input_value()==''
    assert 'Special Delivery' in kind.locator('option[value=delivery]').inner_text()
   elif not combo:p.get_by_label('Target',exact=True).select_option(index=1)
   assert kind.locator('option[value='+('chicken' if turkey else 'turkey')+']').count()==0
   if turkey:assert 'Stone Cold Turkey' in kind.locator('option[value=turkey]').inner_text()
   kind.select_option('both' if combo else effect)
   if combo:p.get_by_label('Message',exact=True).fill('Cluck')
   else:assert not p.get_by_label('Message',exact=True).is_visible()
   click('Review taunt')
   p.wait_for_function("document.querySelector('.chicken-film')?.dataset.ready==='true'")
   assert p.evaluate('calls')==0
   click('Spend 2 points' if combo else 'Spend 1 point')
   click('Back')
   if not combo:
    assert kind.locator('option[value='+effect+']').count()==0
    assert p.get_by_label('Target',exact=True).is_disabled()
    kind.select_option('speech')
    p.get_by_label('Message',exact=True).fill('Cluck')
    click('Review taunt')
    click('Spend 1 point')
    click('Back')
   p.locator('.taunt-modal summary').filter(has_text='Taunt history').click()
   p.get_by_role('button',name='Replay',exact=True).first.click()
   p.wait_for_function("document.querySelector('.chicken-film')?.dataset.ready==='true'")
   assert p.evaluate('calls')==(1 if combo else 2)
   assert p.evaluate('k=>visibleDay().overall.find(r=>r.profile_key===k).points',hero)==13
   assert not errors,errors
   click('Close taunts')
   canvas=p.locator('.champion .podium-gesture')
   canvas.wait_for()
   assert canvas.get_attribute('data-gesture')==effect
   assert not p.locator('.taunt-stage').count()
   assert p.locator('.podium-speech').inner_text().endswith('Cluck')
   assert not p.locator('.champion .champion-art').is_visible()
   p.evaluate('render()')
   canvas.wait_for()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   # Check the painted sprite, including its transparent padding, against the live figure.
   bounds=canvas.evaluate("""c=>{
    const f=c.closest('.champion-figure'),r=f.getBoundingClientRect(),b=c.getBoundingClientRect();
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let top=c.height,bottom=-1;
    for(let p=3;p<pixels.length;p+=4)if(pixels[p]>128){
     let y=Math.floor(p/4/c.width);top=Math.min(y,top);bottom=Math.max(y,bottom);
    }
    return [f.dataset.actor,Math.abs(r.left+r.width/2-b.left-b.width/2),
      (r.bottom-b.top-(bottom+1)*b.height/c.height)/Math.min(r.width,r.height),
      (bottom-top)*b.height/c.height/Math.min(r.width,r.height),getComputedStyle(c).transform];
   }""")
   assert bounds[0]==hero and bounds[1]<2 and -.02<bounds[2]<.09 and .46<bounds[3]<1.18,bounds
   assert not p.locator('dialog[open],.taunt-stage').count()
   if delivery:
    left=p.evaluate("victim=>{const all=Array.from(document.querySelectorAll('#podium .champion-figure'));return all.find(f=>f.dataset.actor===victim).getBoundingClientRect().left<document.querySelector('.performing').getBoundingClientRect().left}",victim)
    assert left==(not combo),(victim,left)
    assert ('matrix(-1' in bounds[4])== (not combo),bounds
    p.locator('.champion-figure[data-actor="'+victim+'"] span').filter(has_text='!').wait_for(timeout=5000)
    # At the held reveal, the hand should clear the old low reach without lifting the boots.
    p.wait_for_timeout(500)
    hand,feet=canvas.evaluate("""c=>{
     const a=c.getContext('2d').getImageData(0,0,240,259).data;
     let hand=-1,feet=-1;
     for(let i=0;i<a.length;i+=4)if(a[i+3]>128){
      feet=Math.floor(i/960);
      if(i/4%240>=195)hand=feet;
     }
     return [hand,feet];
    }""")
    assert 110<=hand<=169 and feet>=256,(hand,feet)
   canvas.wait_for(state='detached',timeout=8000)
   assert p.locator('.champion .champion-art').is_visible()
   assert not p.locator('.podium-speech').count()
   assert not errors,errors
   tested.add(effect)
   print(effect,'passed',width)
   p.close()
   continue
  assert not p.locator('option[value=chicken]').count()
  if width==375:
   assert not p.locator('.taunt-tools').count()
   assert p.get_by_label('Taunt',exact=True).input_value()==''
   print('Production controls passed')
   p.close()
   continue
  p.locator('.taunt-tools summary').click()
  click('Test with sample scores')
  kind=p.get_by_label('Taunt',exact=True)
  assert kind.input_value()==''
  assert kind.locator('option[value=speech]').inner_text()=='Text Taunt'
  kind.select_option('speech')
  assert kind.locator('option:disabled').all_text_contents()==['Double Trouble']
  p.get_by_label('Message',exact=True).fill('Hello everyone')
  click('Show test taunt')
  assert p.locator('blockquote').inner_text()=='Hello everyone'
  assert not p.evaluate('calls')
  click('Exit test')
  assert p.get_by_role('button',name='Review taunt').is_disabled()
  assert kind.input_value()==''
  assert kind.locator('option[value=speech]').inner_text()=='Text Taunt'
  assert not p.get_by_label('Message',exact=True).is_visible()
  kind.select_option('speech')
  p.get_by_label('Message',exact=True).fill('draft')
  p.get_by_label('Target',exact=True).select_option(index=1)
  assert kind.input_value()==''
  assert kind.locator('option[value=speech]').inner_text()=='Text Taunt'
  assert p.get_by_role('button',name='Review taunt').is_disabled()
  assert not p.evaluate('calls')
  kind.select_option('speech')
  assert kind.locator('option[value=delivery]:enabled').count()==1
  p.get_by_label('Message',exact=True).fill('<b>test</b>')
  click('Review taunt')
  click('Edit')
  assert p.get_by_label('Message',exact=True).input_value()=='<b>test</b>'
  click('Review taunt')
  assert p.locator('blockquote').inner_text()=='<b>test</b>'
  assert p.evaluate('document.querySelector(".taunt-modal").scrollWidth<=document.querySelector(".taunt-modal").clientWidth')
  click('Spend 1 point')
  click('Back')
  p.locator('.taunt-modal summary').filter(has_text='Taunt history').click()
  click('Replay')
  click('Back')
  assert p.evaluate('calls')==1
  assert p.evaluate('k=>visibleDay().overall.find(r=>r.profile_key===k).points',hero)==14
  click('Close taunts')
  p.evaluate("""key=>{
   const row={profile_key:key,name:'DattBoxx'};
   const {p,full,career}=resolveProfile(row);
   renderAchievements(p,full,career,key);
  }""",hero)
  assert p.locator('[data-achievement="taunt-karma"]').count()==1
  assert p.locator('[data-achievement^="taunt-"]').count()==1
  p.evaluate("""key=>{
   setQuestIdentity(null);
   const {p,full,career}=resolveProfile({profile_key:key,name:'DattBoxx'});
   renderAchievements(p,full,career,key);
  }""",hero)
  assert p.locator('[data-achievement^="taunt-"]').count()==0
  assert not errors,errors
  print(width,'passed')
  p.close()

 # Exercise the exact preview link without Supabase, an account, or a tap.
 for motion in ('no-preference','reduce'):
  p=b.new_page(viewport=dict(width=390,height=844),reduced_motion=motion)
  p.route('**/*',serve)
  p.goto('https://localhost/daily-scores-preview/?podiumDemo=chicken')
  p.wait_for_selector('#champions-title button',timeout=5000)
  canvas=p.locator('.champion .podium-gesture')
  if motion=='reduce':
   assert canvas.count()==0
   click('▶ Play Chicken Taunt')
  canvas.wait_for(timeout=4000)
  assert canvas.bounding_box()['y']<700
  assert p.locator('#champions-title button').bounding_box()['y']<canvas.bounding_box()['y']
  # Check actual golden costume pixels in a middle frame.
  p.wait_for_function('''()=>{
   const c=document.querySelector(".podium-gesture");
   if(!c)return false;
   const d=c.getContext("2d").getImageData(0,0,190,266).data;
   let gold=0;for(let i=0;i<d.length;i+=4)if(d[i]>235&&d[i+1]>140&&d[i+1]<220&&d[i+2]<100&&d[i+3])gold++;
   return gold>1500
  }''',timeout=4000)
  canvas.wait_for(state='detached',timeout=6500)
  click('↻ Replay Chicken Taunt')
  canvas.wait_for(timeout=3000)
  print('Podium demo passed',motion)
  p.close()

assert tested==registered,(tested,registered)
