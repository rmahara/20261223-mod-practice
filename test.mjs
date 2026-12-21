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
let registered='',calls=[],response='まだ決められない',status='pending'
$.command={register:async spec=>{registered=spec.name}}
$.fs={read:async()=>status}
$.ui.ask=async (question,{options})=>{calls.push(question);return options.length===2?options[0]:response}
await handlers['session.start']($,{},async()=>{})
assert.equal(registered,'locking')
const run=async(args='')=>{calls=[];return (await handlers['command.run']($,{args})).text}
assert.match(await run('plain'),/確定していません/)
assert.equal(calls.length,1)
assert.match(await run(),/まだ選ぶ必要/)
assert.equal(calls.length,1)
status='ready'
assert.match(await run(),/保留/)
assert.equal(calls.length,2)
for(response of ['楽観的排他制御','悲観的排他制御'])assert.ok((await run()).includes(response))
cwd+='/other'
await run()
assert.equal(calls.length,0)
console.log('SQLite 3方式・比較前の保留・確認後の選択・別フォルダ OK')
