/* Isolated counterfactuals for the existing earned-run/RNG rule. No production source writes.
   Reuse the exact saved world and game/physical helpers supplied by that rule. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=({root,world,helpers,seqs,seeds,mode})=>{
  let engine=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
  const replaceOnce=(from,to)=>{assert.equal(engine.split(from).length-1,1,'one exact earned-run control boundary');engine=engine.replace(from,to);};
  if(mode==='legacy-hook')replaceOnce('const ra=WORLD_BUILD>0?x.er:(x.r||0), hook=','const ra=x.er, hook=');
  else if(mode==='muted-earned')replaceOnce('const z=earnedBasesStep(before,play);v.outs+=batOut;','const z={...earnedBasesStep(before,play),scored:[]};v.outs+=batOut;');
  else throw Error('unknown earned-run control: '+mode);
  return new Function('world','seqs','seeds',engine+'\n'+helpers+String.raw`
    G=JSON.parse(world);worldReset();
    return seqs.map((seq,i)=>{__seed(seeds[i]);const g=ge765Game(seq),earned=['h','a'].map(k=>g.S[k].pitchers.map(id=>[id,g.S[k].box.get(id).er]));
      return {hash:ge765Physical(g),physical:ge765Physical(g,true),earned,rng:__rngState(),calls:__rngCalls()};});
  `)(world,seqs,seeds);
};
