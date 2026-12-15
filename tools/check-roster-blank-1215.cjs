'use strict';
// Run against the self-contained page and again with ROSTER_SITE=site.
// Spreadsheet writers can persist a blank as a missing value, <v/> or an
// uncached formula. A typed zero is an intentional edit in records-only mode.
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page})=>{
  const results=await page.evaluate(async()=>{
    const codec=await exlLoad(), {strToU8:bytes,strFromU8:text,zipSync,unzipSync}=fflate;
    const h=rsStatCols().map(c=>c[1]);
    const player={이름:'온별솔',구단:'해안 별',생년월일:'2000-10-10'};
    const stats={...player,리그:'1군',구분:2026,역할:'투수',경기:22,이닝:'123.2',승:9,삼진:110};
    const book={로스터:[['항목','값'],['이름','연습용'],['시즌',2027]],
      구단:[['id','구단명','약칭','연고지'],[0,'해안 별','별','해안']],
      선수:[['번호','구단','이름','생년월일','포지션','투타'],[1,player.구단,player.이름,player.생년월일,'SP','우투우타']],
      기록:[h,h.map(k=>stats[k]??'')]};
    const before=JSON.stringify(book);
    const input={기록:[['이름','구단','생년월일','구분','경기','이닝','삼진','승'],
      [player.이름,player.구단,player.생년월일,2026,24,'140.1',119,23]]};
    const files=unzipSync(codec.write(input)), path='xl/worksheets/sheet1.xml', xml=text(files[path]);
    const rel='xl/_rels/workbook.xml.rels';
    files[rel]=bytes(text(files[rel]).replace('</Relationships>',
      '<Relationship Id="shared" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>'));
    files['xl/sharedStrings.xml']=bytes('<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>4</t></si></sst>');
    const out=[];
    for(const cell of ['><v/>',' t="n"><v>  </v>','><f>SUM(H3:H4)</f><v></v>',
      ' t="s"><v/>',' t="s"><v>  </v>','>','><v>0</v>',' t="n"><f>2-2</f><v>0</v>',' t="s"><v>0</v>']){
      files[path]=bytes(xml.replace('<c r="H2"><v>23</v></c>','<c r="H2"'+cell+'</c>'));
      const z=zipSync(files), table=codec.read(z,{table:true,sheets:['기록']}).기록;
      const sync=codec.read(z).기록, asyncRows=(await exlReadWorkbook(codec,z,()=>true)).기록;
      const plan=rsAiPlan(book,table,{task:'records'});
      if(!plan.sheets)throw Error('Unexpected preview result '+plan.errors.join(', '));
      const st=plan.sheets.기록, val=k=>Number(st.at(-1)[st[0].indexOf(k)]);
      out.push([table[1][7],sync[1][7],asyncRows[1][7],val('승'),val('삼진'),st.length]);
    }
    if(before!==JSON.stringify(book))throw Error('Preview mutated the source');
    return out;
  });
  const expected=['','','','','','',0,0,'4'];
  assert.deepEqual(results,expected.map(v=>[v,v,v,v===''?9:Number(v),119,2]));
  console.log('PASS nine blank and zero cases across table import, sync and batched XLSX reads, and pitcher record previews');
});
