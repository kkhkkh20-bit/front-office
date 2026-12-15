/* Front Office workbook codec. ZIP is provided by the game's vendored fflate 0.8.2 (MIT). */
(() => {
  'use strict';
  const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const PKG='http://schemas.openxmlformats.org/package/2006/relationships';
  const TYPES='http://schemas.openxmlformats.org/package/2006/content-types';
  const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml';
  const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const LIMIT=64*1024*1024;
  const esc=s=>String(s).replace(/[&<>"'\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,c=>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]||'');
  const elements=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
  const first=(node,name)=>{
    const child=node.firstElementChild;
    return child?.localName===name?child:node.getElementsByTagNameNS('*',name)[0];
  };
  const column=n=>{
    let s='';
    for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;
    return s;
  };
  const index=s=>{
    let n=0;
    for(let i=0;i<s.length;i++)n=n*26+s.charCodeAt(i)-64;
    return n-1;
  };

  const readable=name=>['구단','선수','기록','로스터','스태프','해외구단','해외선수','해외기록','수상','수비기록','지명이력','구단연혁','구단인물'].includes(name);
  const hasStatKind=(head=[])=>head.some(h=>/^(구분|kind)$/i.test(String(h??'').trim()));

  /* opts.lists {key:[values]} (12-13): a hidden 목록 sheet holds each list; header cells equal to the key or key+digit get an in-cell dropdown.
     errorStyle warning: other text is still allowed (old comma-separated cells keep working).
     opts.rules {header:{min,max,dec,note}} (12-13 bulk): number range check and a short note Excel shows when a cell of that column is selected. */
  function write(sheets,opts){
    const lists=Object.entries(opts&&opts.lists||{}).filter(([k,v])=>k&&Array.isArray(v)&&v.length);
    if(lists.length&&!Object.hasOwn(sheets,'목록'))sheets={...sheets,'목록':(()=>{ const n=Math.max(...lists.map(([,v])=>v.length)); return Array.from({length:n+1},(_,r)=>lists.map(([k,v])=>r?v[r-1]??'':k)); })()};
    const rules=opts&&opts.rules||{}, ruleOf=h=>{ const t=String(h??'').trim(), b=t.replace(/\d+$/,''); return Object.hasOwn(rules,t)?rules[t]:Object.hasOwn(rules,b)?rules[b]:null; };
    const listOf=h=>{ const t=String(h??'').trim(); return lists.findIndex(([k])=>t===k||(t.startsWith(k)&&/^\d+$/.test(t.slice(k.length)))); };
    const names=Object.keys(sheets), parts={}, styled=!!opts?.roster;
    const styles=styled?`<Override PartName="/xl/styles.xml" ContentType="${MIME}.styles+xml"/>`:'';
    const link=styled?`<Relationship Id="style" Type="${REL}/styles" Target="styles.xml"/>`:'';
    const put=(path,xml)=>{parts[path]=fflate.strToU8(XML+xml);};
    const overrides=names.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${MIME}.worksheet+xml"/>`).join('');
    put('[Content_Types].xml',`<Types xmlns="${TYPES}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${MIME}.sheet.main+xml"/>${styles}${overrides}</Types>`);
    put('_rels/.rels',`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    put('xl/workbook.xml',`<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${names.map((name,i)=>
      `<sheet name="${esc(name)}" sheetId="${i+1}"${lists.length&&name==='목록'?' state="hidden"':''} r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
    put('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${PKG}">${names.map((_,i)=>
      `<Relationship Id="rId${i+1}" Type="${REL}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}${link}</Relationships>`);
    if(styled)put('xl/styles.xml',`<styleSheet xmlns="${NS}">
      <fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/></font></fonts>
      <fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17354E"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17685C"/><bgColor indexed="64"/></patternFill></fill></fills>
      <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
      <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${[2,3].map(id=>`<xf numFmtId="0" fontId="1" fillId="${id}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`).join('')}</cellXfs>
      <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
    names.forEach((name,i)=>{
      const rows=sheets[name], hide=rows[0]?.[0]==='id';
      const head=rows[0]||[], grid=styled&&name!=='목록'&&head.length, filter=grid&&!['로스터','설명','사용법','AI에게 줄 설명'].includes(name);
      const freeze=filter?Math.min(3,Math.max(1,head.indexOf('이름')+1,head.indexOf('구단명')+1,head.indexOf('생년월일')+1),head.length-1):0;
      const view=grid?`<sheetViews><sheetView workbookViewId="0"><pane ${freeze?'xSplit="'+freeze+'" ':''}ySplit="1" topLeftCell="${column(freeze)}2" activePane="${freeze?'bottomRight':'bottomLeft'}" state="frozen"/></sheetView></sheetViews>`:'';
      const cols=grid?'<cols>'+head.map((h,j)=>{
        const label=String(h||''), width=(label==='사용 방법'||name==='AI에게 줄 설명'&&j===1)?122:label==='설명'?85:label==='값'?38:
          /^(구단명|구단|그해 구단|병역|보직 코드|이름|사진|로고|항목|출신 학교)$/.test(label)?23:
          Math.min(38,Math.max(14,6+label.replace(/[^ -~]/g,'xx').length));
        return `<col min="${j+1}" max="${j+1}"${!j&&hide?' hidden="1"':''} width="${width}" customWidth="1"/>`;
      }).join('')+'</cols>':hide?'<cols><col min="1" max="1" hidden="1" width="9" customWidth="1"/></cols>':'';
      const data=rows.map((row,r)=>`<row r="${r+1}"${!r&&grid?' ht="24" customHeight="1"':''}>${row.map((val,c)=>{
        if(val==null||val==='')return '';
        const ref=column(c)+(r+1);
        if(typeof val==='number'&&Number.isFinite(val))return `<c r="${ref}"><v>${val}</v></c>`;
        const style=!r&&grid?' s="'+(!filter||['id','이름','구단','생년월일','번호','포지션'].includes(val)?1:2)+'"':'';
        return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${esc(val)}</t></is></c>`;
      }).join('')}</row>`).join('');
      const readOnly=name==='기록'&&!hasStatKind(rows[0])?'<sheetProtection sheet="1" objects="1" scenarios="1"/>':'';
      const last=Math.max(rows.length+300,1000), cut=(s,n)=>{ s=String(s??''); return s.length>n?s.slice(0,n-1)+'…':s; };
      const dv=name==='목록'||name==='설명'||name==='로스터'||(!lists.length&&!Object.keys(rules).length)?[]:(rows[0]||[]).map((h,c)=>{ const j=listOf(h), R=ruleOf(h)||{}, ref=`sqref="${column(c)}2:${column(c)}${last}"`;
        const note=R.note?` showInputMessage="1" promptTitle="${esc(cut(String(h).trim(),32))}" prompt="${esc(cut(R.note,250))}"`:'';
        if(j>=0)return `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorStyle="warning"${note} ${ref}><formula1>'목록'!$${column(j)}$2:$${column(j)}$${lists[j][1].length+1}</formula1></dataValidation>`;
        if(Number.isFinite(R.min)&&Number.isFinite(R.max))return `<dataValidation type="${R.dec?'decimal':'whole'}" operator="between" allowBlank="1" showErrorMessage="1" errorStyle="warning" errorTitle="범위" error="${esc(R.min+'~'+R.max+' 사이로 넣어 주세요.')}"${note} ${ref}><formula1>${R.min}</formula1><formula2>${R.max}</formula2></dataValidation>`;
        if(note)return `<dataValidation allowBlank="1"${note} ${ref}/>`; return ''; }).filter(Boolean);
      const valid=dv.length?`<dataValidations count="${dv.length}">${dv.join('')}</dataValidations>`:'';
      const filters=filter&&rows.length>1?`<autoFilter ref="A1:${column(head.length-1)}${rows.length}"/>`:'';
      put(`xl/worksheets/sheet${i+1}.xml`,`<worksheet xmlns="${NS}">${view}${cols}<sheetData>${data}</sheetData>${readOnly}${filters}${valid}</worksheet>`);
    });
    return fflate.zipSync(parts,{level:3});
  }
  // The title screen can return control to the browser between batches.
  // Synchronous callers consume the same iterator, including all XML and size checks.
  function* readSteps(bytes,opts={}){
    let size=0;
    const unpack=(wanted)=>fflate.unzipSync(bytes,{filter:part=>{
      if(!wanted(part.name))return false;
      size+=part.originalSize;
      if(size>LIMIT)throw Error('엑셀 압축을 푼 크기가 64MB를 넘습니다.');
      return true;
    }});
    const parse=(parts,path)=>{
      if(!Object.hasOwn(parts,path))throw Error('엑셀 파일에 필요한 문서가 없습니다.');
      const xml=fflate.strFromU8(parts[path]);
      if(/<!DOCTYPE/i.test(xml))throw Error('지원하지 않는 엑셀 문서 형식입니다.');
      const doc=new DOMParser().parseFromString(xml,'application/xml');
      if(first(doc,'parsererror'))throw Error('엑셀 문서를 읽을 수 없습니다.');
      return doc;
    };
    const resolve=(base,target)=>{
      const url=new URL(target,'https://workbook.invalid/'+base);
      if(url.origin!=='https://workbook.invalid')throw Error('외부 엑셀 문서는 불러올 수 없습니다.');
      return decodeURIComponent(url.pathname.slice(1));
    };
    const rels=doc=>elements(doc,'Relationship');
    const root=unpack(n=>n==='_rels/.rels');
    const office=rels(parse(root,'_rels/.rels')).find(e=>e.getAttribute('Type')?.endsWith('/officeDocument'));
    if(!office)throw Error('엑셀 통합 문서를 찾을 수 없습니다.');
    const book=resolve('',office.getAttribute('Target'));
    const split=book.lastIndexOf('/')+1, bookRels=book.slice(0,split)+'_rels/'+book.slice(split)+'.rels';
    const meta=unpack(n=>n===book||n===bookRels);
    const workbook=parse(meta,book), links=rels(parse(meta,bookRels)).filter(e=>e.getAttribute('TargetMode')!=='External');
    const date1904=/^(1|true)$/i.test(first(workbook,'workbookPr')?.getAttribute('date1904')||'');
    const sharedLink=links.find(e=>e.getAttribute('Type')?.endsWith('/sharedStrings'));
    const sharedPath=sharedLink&&resolve(book,sharedLink.getAttribute('Target'));
    const paths=new Map(links.filter(e=>e.getAttribute('Type')?.endsWith('/worksheet'))
      .map(e=>[e.getAttribute('Id'),resolve(book,e.getAttribute('Target'))]));
    // A table import reads only the visible worksheets explicitly selected by the creator.
    const available=elements(workbook,'sheet');
    const visible=available.filter(sheet=>!['hidden','veryHidden'].includes(sheet.getAttribute('state'))&&
      paths.has(Array.from(sheet.attributes).find(a=>a.localName==='id')?.value));
    if(opts.table&&opts.names)return visible.map(sheet=>sheet.getAttribute('name'));
    const chosen=!opts.table?available:!opts.sheets?visible.slice(0,1):visible.filter(sheet=>opts.sheets.includes(sheet.getAttribute('name')));
    const sheets=chosen.map(sheet=>[sheet.getAttribute('name'),
      paths.get(Array.from(sheet.attributes).find(a=>a.localName==='id')?.value)]);
    const readablePaths=new Set(sheets.filter(([name])=>opts.table||readable(name)).map(([,path])=>path));
    const files=unpack(n=>n===sharedPath||readablePaths.has(n));
    const plain=node=>{
      let text='';
      for(let e=node.firstElementChild;e;e=e.nextElementSibling){
        if(e.localName==='t')text+=e.textContent;
        else if(e.localName==='r')text+=first(e,'t')?.textContent||'';
      }
      return text;
    };
    const shared=sharedPath?elements(parse(files,sharedPath),'si').map(plain):[];
    const result=[];
    for(const [name,path] of sheets){
      if(!path||(!opts.table&&!readable(name))){ result.push([name,[]]); continue; }
      const rows=[], list=elements(parse(files,path),'row');
      let n=0;
      for(const row of list){
        if(!(n%96))yield {name,n,total:list.length};
        n++;
        const r=row.hasAttribute('r')?Number(row.getAttribute('r'))-1:rows.length;
        if(!Number.isInteger(r)||r<0||r>=20000)throw Error('엑셀은 시트당 20,000행까지 불러올 수 있습니다.');
        const cells=[];
        for(const cell of elements(row,'c')){
          const col=/^[A-Z]{1,3}/.exec(cell.getAttribute('r')||'');
          const c=col?index(col[0]):cells.length;
          if(c>=256)continue;
          const type=cell.getAttribute('t');
          if(type==='inlineStr'){
            const value=first(cell,'is');
            cells[c]=value?plain(value):'';
            continue;
          }
          const val=first(cell,'v')?.textContent;
          // No cached value is a blank, even when a writer emitted <v/>.
          // A real zero is meaningful both as a stat and a shared-string index.
          if((!type||type==='n'||type==='s')&&!val?.trim())cells[c]='';
          else if(type==='s')cells[c]=shared[Number(val)]??'';
          else if(type==='e')cells[c]=val||'#오류';
          else if(type==='d')cells[c]=(val||'').slice(0,10);
          else if(val!=null&&(!type||type==='n')&&Number.isFinite(+val)){
            if(r>0&&/^(생년월일|생일|출생일|생년일|birth|dob|birthday|birthdate|dateofbirth)$/i.test(String(rows[0]?.[c]??'').replace(/[\s._-]/g,''))&&+val>=1&&+val<=100000){
              const origin=date1904?Date.UTC(1904,0,1):Date.UTC(1900,0,1)-(+val<60?1:2)*86400000;
              cells[c]=new Date(origin+Math.floor(+val)*86400000).toISOString().slice(0,10);
            }else cells[c]=+val;
          }else cells[c]=val??'';
        }
        rows[r]=cells;
        if(!opts.table&&r===0&&name==='기록'&&!hasStatKind(cells)&&cells.includes('연도')&&cells.includes('리그')){ rows.length=1; break; }
      }
      const values=Array.from(rows,row=>row||[]);
      result.push([name,values]);
      yield {name,n,total:list.length,rows:values};
    }
    return Object.fromEntries(result);
  }
  function read(bytes,opts){
    const steps=readSteps(bytes,opts);
    let item;
    do{ item=steps.next(); }while(!item.done);
    return item.value;
  }
  globalThis.FrontOfficeXlsx={read,readSteps,write};
})();
