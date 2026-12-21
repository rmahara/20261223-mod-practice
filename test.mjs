import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {existsSync} from 'node:fs'
const src=readFileSync(existsSync('mod/coach.js')?'mod/coach.js':'coach.js','utf8').replace('export function register','function register')
const lab={mode:'normal',root:'D:/demo'}
let cwd=lab.root, random=0, asks=0, toast='', choice=0
const handlers={}
vm.runInNewContext(src+'\nregister(on)',{lab,Math:{floor:Math.floor,random:()=>random},
 on:(name,...args)=>handlers[name]=args.at(-1)})
const $={session:{cwd:async()=>cwd},ui:{ask:async(q,opts)=>{asks++;if(choice===3)throw Error('closed');return opts[choice]},toast:s=>toast=s}}
let id=0
async function turn(expectAsk,fields={}){
 const before=asks
 const result=await handlers['turn.complete']($,{answer:'完了\n【上書き防止完成】',reason:'answer',turnId:String(++id),...fields},async()=>42)
 assert.equal(asks-before,Number(expectAsk))
 assert.equal(result,42)
}
await turn(false,{answer:'途中です'})
await turn(false,{reason:'aborted'})
await turn(false,{agentId:'child'})
cwd+='/other'
await turn(false)
cwd=lab.root
for(random of [0,0.333,1/3,0.5,0.99]) await turn(random<1/3)
lab.mode='hit'
for(random of [0,0.5,0.99]){
 choice=random===0.5?1:0
 toast=''
 await turn(true)
 assert.match(toast,/正解/)
}
await turn(false,{turnId:String(id)})
choice=1;random=0;await turn(true);assert.match(toast,/答え/)
toast=''
for(choice of [2,3]) await turn(true)
assert.equal(toast,'')
lab.mode='miss'
await turn(false)
console.log('クイズ OK ｜ 完成・抽選境界・3問・誤答・中断・重複・スキップ・別フォルダ')
import {experiment,modes} from './task/experiment.mjs'
const [none,opt,pess]=modes.map(experiment)
assert.equal(none.at(-1).db.boxes,10)
assert.equal(none.at(-1).db.delivery,'午後')
assert.equal(opt.at(-2).db.delivery,'午前')
assert.equal(opt.at(-2).b.delivery,'午後')
assert.equal(pess[1].b,null)
for(const frames of [opt,pess]){
 assert.equal(frames.at(-1).db.boxes,12)
 assert.equal(frames.at(-1).db.delivery,'午後')
}
assert.deepEqual(JSON.parse(readFileSync('task/frames.js','utf8').split('=')[1]),[none,opt,pess])
import {render} from './page.mjs'
const qs=['お知らせの配信方法は？','参加者の集計は？'].map(question=>({question,options:[{label:'<script>',description:'説明'}, {label:'別案'}]}))
const event={questions:qs,secret:'unrelated'}
let n=0,original=0,ask=0
const doc={meaning:'何を決めるか',scene:'場面',options:qs[0].options.map(()=>({term:'用語',effect:'例',tradeoff:'条件'})),check:'注意'}
$.model={complete:async({prompt})=>{
  n++
  assert.ok(!prompt.includes('unrelated'))
  assert.equal(JSON.parse(prompt)[1].options[0].description,'説明')
  return {isAnswered:true,text:JSON.stringify([doc,doc])}
}}
$.http={fetch:async(url,{body})=>{
 const page=render(JSON.parse(body))
 assert.ok(page.includes('&lt;script&gt;')&&!page.includes('<script>'))
 return {status:200}
}}
$.ui.resolve=()=>({Box:x=>x,Text:x=>x,Link:x=>x})
const mount=questions=>handlers['ui.render']($,{props:{questions}},async()=>1)
$.ui.ask=async question=>{
 ask++
 assert.match(JSON.stringify(await mount([{question,options:[]}])),/比較資料/)
 return '説明を確認した'
}
const run=()=>handlers['tool.call']($,event,async e=>{
 original++
 assert.equal(e,event)
 return mount(qs)
})
assert.match(JSON.stringify(await run()),/何を決めるか/)
assert.deepEqual([n,original,ask],[1,1,1])
assert.equal(await mount(qs),1)
$.ui.ask=async()=>'今は保留する'
assert.ok((await run()).deny)
assert.equal(original,1)
cwd+='/outside'
await run()
assert.equal(n,2)
cwd=lab.root
$.model.complete=async()=>({isAnswered:true,text:'[]'})
assert.equal(await run(),1)
assert.match(toast,/生成できません/)
$.model.complete=async()=>{throw Error('network')}
assert.equal(await run(),1)
assert.equal(original,4)
console.log('SQLite・複数質問・入力範囲・HTMLエスケープ・保留・失敗時・別フォルダ OK')
