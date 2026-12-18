const fs=require('fs'),path=require('path');
/* GA4 12-19: find references to the given names that no enclosing scope and no top-level script declares
   (ReferenceError 'pri is not defined'). extra: [[file, source]] parsed as UI sources (self-check). */
module.exports=(root,names,bundles=['ui'],extra=[])=>{const acorn=require(path.join(root,'tools/node_modules/acorn')),walk=require(path.join(root,'tools/node_modules/acorn-walk'));
 const man=JSON.parse(fs.readFileSync(path.join(root,'src/modules.json'),'utf8')),want=new Set(names),out=[];
 const pat=(p,a)=>{if(!p)return;if(p.type==='Identifier')a.push(p.name);else if(p.type==='ObjectPattern')p.properties.forEach(q=>pat(q.type==='RestElement'?q.argument:q.value,a));else if(p.type==='ArrayPattern')p.elements.forEach(e=>pat(e,a));else if(p.type==='AssignmentPattern')pat(p.left,a);else if(p.type==='RestElement')pat(p.argument,a);};
 const own=st=>{const a=[];if(!st)return a;if(st.type==='VariableDeclaration')st.declarations.forEach(d=>pat(d.id,a));else if((st.type==='FunctionDeclaration'||st.type==='ClassDeclaration')&&st.id)a.push(st.id.name);return a;};
 const isFn=n=>/Function/.test(n.type);
 const vars=fn=>{const a=[];const go=n=>{if(!n||typeof n.type!=='string')return;if(n!==fn&&isFn(n))return;if(n.type==='VariableDeclaration'&&n.kind==='var')n.declarations.forEach(d=>pat(d.id,a));for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&typeof x.type==='string'&&go(x));else if(v&&typeof v.type==='string')go(v);}};go(fn.body);return a;};
 const asts=[],glob=new Set();
 for(const b of ['engine','ui','graphics'])for(const f of man.bundles[b]){if(!/\.js$/.test(f))continue;const s=fs.readFileSync(path.join(root,f),'utf8');if(![...want].some(n=>s.includes(n)))continue;const ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'script',locations:true});for(const x of ast.body)for(const n of own(x))if(want.has(n))glob.add(n);for(const n of want)if(s.includes('window.'+n+'=')||s.includes('globalThis.'+n+'='))glob.add(n);if(bundles.includes(b))asts.push([f,ast]);}
 for(const [f,src] of extra)asts.push([f,acorn.parse(src,{ecmaVersion:'latest',sourceType:'script',locations:true})]);
 for(const [f,ast] of asts)walk.fullAncestor(ast,(node,st,anc)=>{if(node.type!=='Identifier'||!want.has(node.name)||glob.has(node.name))return;const par=anc[anc.length-2];
  if(par&&((par.type==='MemberExpression'&&par.property===node&&!par.computed)||((par.type==='Property'||par.type==='MethodDefinition'||par.type==='PropertyDefinition')&&par.key===node&&!par.computed)||/Labeled|Break|Continue/.test(par.type)))return;
  for(let i=anc.length-2;i>=0;i--){const a=anc[i];let d=[];if(isFn(a)){a.params.forEach(p=>pat(p,d));if(a.id)d.push(a.id.name);d.push(...vars(a));}else if(a.type==='BlockStatement'||a.type==='Program'||a.type==='StaticBlock')a.body.forEach(x=>d.push(...own(x)));else if(/^For/.test(a.type))d.push(...own(a.init||a.left));else if(a.type==='CatchClause')pat(a.param,d);else if(a.type==='ClassExpression'&&a.id)d.push(a.id.name);if(d.includes(node.name))return;}
  out.push(f+':'+node.loc.start.line+' '+node.name);},walk.base);
 return out;};
