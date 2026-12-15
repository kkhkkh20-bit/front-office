'use strict';

// Regular season + stove league. Optionally supply MARKET_BASE_ENGINE to
// compare the same seed to an engine built before community coverage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const headless=require('./lib/headless-season.cjs');
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function simulate(file,active){
  const engine=fs.readFileSync(file,'utf8');
  return new Function('SEED','assert','digest','active','report',engine+headless.rng+String.raw`
    const NEW_GAME_ONLY=false, mark=()=>{}, finish=()=>null;
  `+headless.play+String.raw`
    const end=dnum(G.year+1,1,24), first=G.day, path=[], ids=new Map(), totals={}, titles=new Set(), gallery=new Set();
    const speakers=new Set(), forecasts=new Set(), results={hit:0,miss:0,unproven:0}, snapshots=[];
    let fresh=0, peak=0, days=0, guesses=0, disputes=0, bare=0, repeated=0;
    const sample=[];
    function snapshot(){
      // amBootMs is the engine's wall-clock boot measurement.
      const {galTips:tips,galDesk:leads,galWatch:watch,...rest}=G;
      snapshots.push([G.day,digest({...rest,amBootMs:0})]);
    }
    while(G.day<end&&days++<480){
      assert.ok(step(),'Season stopped on day '+G.day);
      // Freeze the scores for every team and the deals made today.
      path.push(digest([G.day,calls,value,G.sea?.rec,G.sea?.tl?.map(rows=>rows?.at(-1)),
        G.trades?.filter(t=>t.d===G.day),G.lgTrades?.filter(t=>t.d===G.day),
        G.games?.[0]?.gid,G.games?.[0]?.hs,G.games?.[0]?.as]));
      if(days%30===1)snapshot();
      if(!active)continue;
      const start=calls, before=days%30===1?digest(G):null;
      const L=galDeskFeed(), keys=new Set(L.map(x=>x.article.id)), posts=new Set(L.map(x=>x.thread.id));
      assert.equal(keys.size,L.length);assert.equal(posts.size,L.length);
      assert.ok((G.galDesk||[]).length<=24&&(G.galWatch||[]).length<=20&&(G.galTips?.L||[]).length<=18);
      const memory=Object.values(G.galTips?.form||{});
      assert.ok(memory.length<=3&&memory.every(notes=>notes.length<=2));
      peak=Math.max(peak,JSON.stringify([G.galDesk,G.galWatch,G.galTips]).length);
      const card=galTipTable();
      assert.equal(card.reduce((n,r)=>n+r.hit+r.miss+r.wait+r.unproven,0),galTips().reduce((n,q)=>n+q.picks.length,0));
      for(const q of galTips()){
        if(!q.res||forecasts.has(q.n))continue;
        forecasts.add(q.n);for(const res of q.res)results[res.k]++;
      }
      for(const {thread:t,article:a} of L){
        assert.ok(t.d===a.d&&a.d<=G.day&&t.id===a.postId&&a.id===t.articleId);
        assert.ok(a.related.every(e=>keys.has(e.articleId)&&posts.has(e.id)),'Missing link '+a.id);
        const text=[a.t,t.title];
        if(t.tip)text.push(a.b,t.body,t.cm.map(c=>c.t));
        if(ids.has(a.id)){assert.deepEqual(text,ids.get(a.id),'Rewritten post '+a.id);continue;}
        ids.set(a.id,text);
        totals[a.desk]=(totals[a.desk]||0)+1;
        assert.doesNotMatch(JSON.stringify([a,t]),/undefined|NaN|\{[A-Z]+\}|씨발|시발|ㅅㅂ|ㅂㅅ|ㅈㄹ|ㅈㄴ|ㅆㅂ|병신|좆|새끼/);
        for(const lines of [a.cm,t.cm])for(const [i,c] of lines.entries()){
          assert.ok(c.t&&c.nick);
          if(c.re)assert.ok(c.parent<i&&c.to===lines[c.parent].nick&&c.to!==c.nick,a.id+' reply '+i);
        }
        if(t.blind){
          assert.ok(a.ref==null&&a.tid==null&&a.op==null&&a.clubs.length===0);
          const q=galTips().find(q=>q.n===t.tip.n);
          assert.ok(q&&t.title.includes(q.code)&&a.t.includes(q.code));
          assert.ok(!a.t.includes(q.nm)&&!t.title.includes(q.nm)&&a.related.length===0);
          assert.ok(q.guesses.every(g=>galInitials(g.name)===q.code));
          if(q.guesses.length===2)guesses++;
          if(q.picks.length>1)disputes++;
          if(t.title===q.code)bare++;
          speakers.add(t.w.nick);if(t.tip.old!=null)fresh++;
        }
        if(a.desk==='decode'&&t.tip?.previous){
          repeated++;
          assert.ok(t.cm.some(c=>c.t.includes('닉으로 올라온 글')));
        }
        if(a.desk==='match'){titles.add(a.t);gallery.add(t.title);}
        if(a.tip?.n<=6||a.tip?.previous||a.desk==='reunion'||a.desk==='hit'||a.desk==='match'&&a.d<=G.cal.open+10)
          sample.push([dsh(a.d),a.t,t.title,t.body,t.cm.slice(0,3).map(c=>c.t)]);
      }
      if(before){
        galPosts('lg',[]);
        assert.equal(digest(G),before,'Reading the gallery changed the save');
      }
      assert.equal(start,calls,'Reading the gallery changed the main RNG');
    }
    assert.equal(G.day,end);
    snapshot();
    if(active){
      for(const k of ['blind','decode','hit','debunk','hold','trade','match','reunion','fa','voice','sign','winter'])assert.ok(totals[k],k);
      assert.ok(fresh>0&&speakers.size>3&&guesses>0&&disputes>0&&bare>0&&repeated>0);
      assert.ok(titles.size>totals.match*.9&&gallery.size>totals.match*.8);
      if(report)report(sample);
      console.log('PASS market coverage',JSON.stringify({first,last:G.day,days,totals,results,fresh,guesses,disputes,bare,repeated,speakers:speakers.size,
        matchTitles:titles.size,matchPosts:gallery.size,maxChars:peak}));
    }
    return {path,snapshots,calls,value};
  `)(121523,assert,digest,active,process.env.OUT?sample=>{
    fs.mkdirSync(process.env.OUT,{recursive:true});
    fs.writeFileSync(path.join(process.env.OUT,'market-stories.json'),JSON.stringify(sample,null,2));
  }:null);
}
const run=simulate(path.resolve(__dirname,'../dist/engine.js'),true);
if(process.env.MARKET_BASE_ENGINE){
  const base=simulate(process.env.MARKET_BASE_ENGINE,false);
  assert.equal(run.path.length,base.path.length);
  run.path.forEach((d,i)=>assert.equal(d,base.path[i],'Results or RNG diverged after step '+(i+1)));
  assert.equal(run.snapshots.length,base.snapshots.length);
  run.snapshots.forEach((s,i)=>assert.deepEqual(s,base.snapshots[i],'Non-community state diverged on day '+s[0]));
  assert.equal(run.calls,base.calls);assert.equal(run.value,base.value);
  console.log('PASS same full state outside community records, daily results and RNG',run.path.length,run.snapshots.length,run.calls);
}
