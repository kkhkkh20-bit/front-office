/* A second tab commits a new IndexedDB body while the first tab has the slot list open.
   A card must keep its own destination even when the old body is no longer cached. */
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

// The next slot's ellipsis must never intercept a click intended for this menu.
function coveredMenuItems(menu){
  const m=menu.getBoundingClientRect(),bad=[];
  for(const s of document.querySelectorAll('.slots .slot-more:not([open])>summary')){
    const r=s.getBoundingClientRect();
    const left=Math.max(0,r.left,m.left),right=Math.min(innerWidth,r.right,m.right);
    const top=Math.max(0,r.top,m.top),bottom=Math.min(innerHeight,r.bottom,m.bottom);
    if(right<=left||bottom<=top)continue;
    const el=document.elementFromPoint((left+right)/2,(top+bottom)/2);
    if(!menu.contains(el))bad.push(el?.getAttribute('aria-label')||el?.className||'outside menu');
  }
  return bad;
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390]){
      const height=width===390?844:768;
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const errors=[];
      await context.route('https://**/*',r=>r.abort());
      const tab=async()=>{
        const p=await context.newPage();
        p.on('pageerror',e=>errors.push(e.message));
        await p.goto(server.url);
        await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
        return p;
      };
      const first=await tab();
      await first.evaluate(async()=>{
        DEMO.on=false;
        withRng(1312,()=>{buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;UI.menu=false;
        CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;
        localStorage.setItem(RP_CFG,'off');
        G.slotProbe='first';
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
        const other={...G,slotProbe:'other'};
        if(!await writeSlotConfirmed(2,packJ(JSON.stringify(other)),slotInfoOf(other),0))throw Error(SAVE_ERR);
        A.toTitle();UI.sstep='slots';render();
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
      });
      const card=first.getByRole('button',{name:'슬롯 1 이어하기',exact:true});
      await card.waitFor();
      const second=await tab();
      await second.evaluate(async()=>{
        const old=await sbCommitted(1), g=unpack(old.body);
        g.slotProbe='newer';g.day++;g.teams[g.user].disp='검수 <팀> & 새 구단';
        if(!await writeSlotConfirmed(1,packJ(JSON.stringify(g)),slotInfoOf(g),old.info.rev,{forceIDB:true,body:old.body}))throw Error(SAVE_ERR);
      });
      await first.waitForFunction(()=>meta().slots[1]?.idb&&!slotHas(1)&&slotHas(2));
      await first.bringToFront();
      assert.equal(await first.evaluate(()=>svFp(prepG())===_svJ&&!SAVE_CONFL),true,'unchanged source');
      // A failed read must leave the old game and the selected destination intact.
      const failed=await first.evaluate(async()=>{
        const w=SaveStore.web;
        try{
          SaveStore.use({...w,big:{...w.big,read:async()=>{throw Error('temporary read error');}}});
          A.tsGo('main');
          const target=document.querySelector('[data-a=tsCont]')?.dataset.v;
          const label=document.querySelector('[data-a=tsCont] span')?.textContent;
          const ok=await A.tsCont();
          return [target,ok,curSlot(),G.slotProbe,UI.title,meta().active,UI.slotMsg,label];
        }finally{SaveStore.use(w);}
      });
      assert.deepEqual(failed.slice(0,6),['1',false,1,'first',true,1]);
      assert.match(failed[6],/슬롯 1의 최신 저장을 읽지 못해/);
      assert.match(failed[7],/^검수 <팀> & 새 구단 · /,'show the new slot name even when its old body is still open');
      await first.evaluate(()=>{UI.slotMsg='';A.tsGo('slots');});
      await card.click();
      await first.waitForFunction(()=>!UI.title||UI.slotMsg);
      const state=await first.evaluate(()=>[curSlot(),G.slotProbe,meta().active,UI.slotMsg||'',UI.confLoad?.key]);
      assert.deepEqual(state.slice(0,3),[1,'newer',1],JSON.stringify(state));
      assert.equal(await first.evaluate(()=>unpack(sbGet(2)).slotProbe),'other');
      // Pause the first tab after readback, while the second commits a different game day.
      await first.evaluate(async()=>{
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
        const read=sbCommitted;
        sbCommitted=async n=>{
          sbCommitted=read;
          const saved=await read(n);
          await new Promise(resolve=>{window.resumeReceipt=resolve;});
          return saved;
        };
        window.manualPoint=A.rpNow();
      });
      await first.waitForFunction(()=>typeof window.resumeReceipt==='function');
      await second.evaluate(async()=>{
        const prev=await sbCommitted(1),g=unpack(prev.body);g.slotProbe='latest';g.day++;
        if(!await writeSlotConfirmed(1,packJ(JSON.stringify(g)),slotInfoOf(g),prev.info.rev,{forceIDB:true,body:prev.body}))throw Error(SAVE_ERR);
      });
      const point=await first.evaluate(async()=>{
        window.resumeReceipt();
        await window.manualPoint;
        const rows=rpOf(1).filter(x=>x.why==='직접');
        if(rows.length!==1)throw Error(UI.rpMsg||'missing manual restore point');
        const restored=unpack(await RpDB.read(rows[0].k));
        return [restored.slotProbe,restored.day===G.day,rows[0].day===G.day];
      });
      assert.deepEqual(point,['newer',true,true],'manual restore point must keep the confirmed game');
      assert.equal(await second.evaluate(async()=>unpack((await sbCommitted(1)).body).slotProbe),'latest');
      // A warning seen before leaving the title must not count as consent after returning.
      await first.evaluate(()=>{G.slotProbe='unsaved';G.day+=2;A.toTitle();});
      await first.waitForFunction(()=>UI.title&&SAVE_CONFL);
      const attempt=()=>first.evaluate(async()=>{
        const ok=await A.tsCont(1);
        return [ok,UI.title,G.slotProbe,!!UI.confLoad,/한 번 더/.test(UI.slotMsg||'')];
      });
      const warned=[false,true,'unsaved',true,true];
      await first.locator('.fb-title [data-a=tsGo][data-v=mode]').click();
      assert.deepEqual(await first.evaluate(()=>[UI.sstep,G.slotProbe,!!UI.confDrop,/한 번 더/.test(UI.slotMsg)]),
        ['main','unsaved',true,true],'the main New Game button must also protect the unsaved tab');
      assert.deepEqual(await attempt(),warned,'first click must warn about the unsaved tab');
      const message=first.locator('.fb-title .note');
      await message.waitFor({state:'visible'});
      const fit=await message.evaluate(e=>{
        const b=e.getBoundingClientRect();
        const toasts=[...document.querySelectorAll('#toast.on')];
        const viewport=document.scrollingElement;
        return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1&&
          viewport.scrollWidth<=innerWidth+1&&(innerWidth<700||viewport.scrollHeight<=innerHeight+1)&&
          !toasts.some(t=>{const r=t.getBoundingClientRect();return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;});
      });
      if(process.env.SHOT_DIR){
        fs.mkdirSync(process.env.SHOT_DIR,{recursive:true});
        await first.screenshot({path:path.join(process.env.SHOT_DIR,'save-conflict-'+width+'.png')});
      }
      assert(fit,'the discard warning must be visible');
      const alert=first.locator('#save-status [role=alert]');
      assert.match(await alert.innerText(),/저장 충돌/);
      assert.equal(await alert.locator('[data-a="rpClean"],[data-a="saveRetry"]').count(),0);
      const [file]=await Promise.all([first.waitForEvent('download'),alert.locator('[data-a="expFile"]').click()]);
      const text=await fs.promises.readFile(await file.path(),'utf8');
      const exported=await first.evaluate(async code=>{
        const backup=JSON.parse(LZString.decompressFromBase64(code));
        return [backup.slotProbe,backup.day===G.day,unpack((await sbCommitted(1)).body).slotProbe,!!UI.confLoad];
      },text);
      await file.delete();
      assert.deepEqual(exported,['unsaved',true,'latest',false],'export keeps both games and cancels confirmation');
      assert.deepEqual(await attempt(),warned);
      await alert.locator('[data-a="slotCopy"]').click();
      await first.waitForFunction(()=>/슬롯 3에 .*따로 저장했습니다/.test(UI.slotMsg||''));
      const copies=await first.evaluate(async()=>{
        const probes=[];
        for(const n of [1,2,3])probes.push(unpack((await sbCommitted(n)).body)?.slotProbe);
        return [curSlot(),G.slotProbe,meta().active,...probes];
      });
      assert.deepEqual(copies,[1,'unsaved',1,'latest','other','unsaved'],'separate copy must preserve both occupied slots and current game');
      assert.deepEqual(await attempt(),warned);
      await first.locator('.fb-title [data-a=tsGo][data-v=slots]').click();
      await first.locator('input[data-a=impFile]').first().setInputFiles({
        name:'slot-backup.txt',mimeType:'text/plain',buffer:Buffer.from(text)
      });
      const dialog=first.locator('#cfm [role=dialog]');
      await dialog.waitFor({state:'visible'});
      assert.match(await dialog.innerText(),/미저장 진행을 닫고 가져올까요/);
      await dialog.locator('[data-a=cfmNo]').click();
      await first.waitForFunction(()=>!UI.cfm);
      assert.deepEqual(await first.evaluate(()=>[curSlot(),G.slotProbe,meta().active,slotUsed(4,meta())]),
        [1,'unsaved',1,false],'cancelling an import must preserve the active game and leave slot 4 empty');
      // With all ten slots listed, the confirmation must be readable at either end of the list.
      await first.locator('[data-a=slotAll]').click();
      const checkPrompt=async(label)=>{
        const status=first.locator('.slots').locator('..').locator('.note').filter({hasText:'한 번 더'});
        await status.waitFor({state:'visible'});
        await first.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        const visible=await status.evaluate(el=>{
          const r=el.getBoundingClientRect(),de=document.scrollingElement;
          return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&
            de.scrollWidth<=innerWidth+1&&(innerWidth<700||de.scrollHeight<=innerHeight+1)&&
            [r.top+3,r.bottom-3].every(y=>el.contains(document.elementFromPoint(r.left+r.width/2,y)));
        });
        if(process.env.SHOT_DIR)await first.screenshot({path:path.join(process.env.SHOT_DIR,'slot-'+label+'-'+width+'.png')});
        assert(visible,label+' confirmation must be fully visible without manually scrolling');
        assert.equal(await status.getAttribute('role'),'alert');
      };
      const secondRow=first.locator('[data-continue-slot="2"]');
      await secondRow.locator('.slot-more>summary').click();
      const menu=secondRow.locator('.slot-menu');
      await menu.waitFor({state:'visible'});
      assert.deepEqual(await menu.evaluate(coveredMenuItems),[],'another slot is above the active slot menu');
      await secondRow.locator('[data-a=slotDel]').click();
      await checkPrompt('delete');
      assert.equal(await first.evaluate(async()=>unpack((await sbCommitted(2)).body).slotProbe),'other');
      await first.locator('[data-a=slotNew][data-v="10"]').click();
      await first.waitForFunction(()=>UI.confDrop?.key==='new10');
      await checkPrompt('new');
      assert.deepEqual(await first.evaluate(()=>[UI.sstep,G.slotProbe,!!UI.delAsk,slotUsed(10,meta())]),
        ['slots','unsaved',false,false],'switching warnings must cancel delete without opening the empty slot');
      await first.getByRole('button',{name:'슬롯 2 이어하기',exact:true}).click();
      await first.waitForFunction(()=>UI.confLoad?.key==='open:2');
      await checkPrompt('load');
      assert.deepEqual(await first.evaluate(()=>[UI.sstep,G.slotProbe,!!UI.confDrop]),['slots','unsaved',false]);
      if(width===1366)assert(await first.locator('#app>.gut').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),
        'the conflict banner must leave the entire slot scroll area within the desktop viewport');
      await first.evaluate(()=>A.tsGo('main'));
      assert.deepEqual(await attempt(),warned,'leaving and returning requires a new warning');
      assert.deepEqual((await attempt()).slice(0,4),[true,false,'latest',false],'a deliberate second click resumes the committed game');
      assert.deepEqual(await first.evaluate(()=>[SAVE_CONFL,SAVE_ERR,!!document.querySelector('#save-status [role=alert]')]),
        [false,'',false],'opening the committed game must clear its retired conflict alert');
      // Floating windows can follow navigation within one save. Player IDs can recur in other saves.
      const editor=await first.evaluate(async()=>{
        G.cfg=G.cfg||{}; G.cfg.edrAck=true;
        const p=playersOf(G.user).find(q=>!q.foreign&&!q.isP&&!q.prospect);
        if(!p||!await saveCurrentConfirmed())throw Error(SAVE_ERR||'cannot prepare editor');
        A.edrPP(p.id);
        const name=document.querySelector('#edr-pp [data-tc$="|name"]');
        if(!name)throw Error('player editor did not open');
        name.value='임시변경'; name.dispatchEvent(new Event('input',{bubbles:true}));
        A.go('roster:list');
        const kept=!!(UI.edrPP?.pend[p.id]?.name==='임시변경'&&document.getElementById('edr-pp'));
        await A.slotLoad(2);
        const other=G.players[p.id],original=other?.name;
        const stale=[!!UI.edrPP,!!document.getElementById('edr-pp')];
        A.ppApply(); // A delayed click must not apply a draft from the previous save.
        const moved=[curSlot(),G.slotProbe,!!other,!!original&&other.name===original];
        G.cfg=G.cfg||{}; G.cfg.edrAck=true;
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
        // Keep the same save and move into a view where the editor is disabled.
        const tab=UI.tab;
        edrEntOpen('s:'+G.user);
        const staff=!!(UI.edrFl&&document.getElementById('edr-fl'));
        UI.tab='uld'; uiSaveSync();
        const locked=[staff,!!UI.edrFl,!!document.getElementById('edr-fl')];
        UI.tab=tab;
        edrEntOpen('c:'+G.user); A.edrMenuOpen(); cxOpen('p:'+p.id,8,8);
        const opened=!!(UI.edrFl&&UI.edrMenu&&UI.edrCx);
        A.toTitle();
        const title=[!!UI.title,!!UI.edrFl,!!UI.edrMenu,!!UI.edrCx,
          !!document.querySelector('#edr-pp,#edr-fl,#edr-menu,#edr-cx')];
        return {kept,stale,moved,locked,opened,title};
      });
      assert.deepEqual(editor,{kept:true,stale:[false,false],moved:[2,'other',true,true],
        locked:[true,false,false],opened:true,title:[true,false,false,false,false]},'editor state must follow only its own game '+JSON.stringify(editor));
      assert.deepEqual(errors,[]);
      console.log(width+'×'+height+' PASS latest selected save across tabs');
      await context.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
