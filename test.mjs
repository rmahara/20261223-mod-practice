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
 const result=await handlers['turn.complete']($,{answer:'完了\n【再発行チェック完成】',reason:'answer',turnId:String(++id),...fields},async()=>42)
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
let registered='',calls=[]
$.command={register:async spec=>{registered=spec.name}}
$.ui.ask=async (question,{options})=>{calls.push(question);return options[2]}
await handlers['session.start']($,{},async()=>{})
assert.equal(registered,'invoice')
for(const args of ['plain','','']){
 const answer=await handlers['command.run']($,{args})
 assert.match(answer.text,/保留/)
}
assert.equal(calls.length,3)
assert.match(calls[0],/補足なし/)
assert.equal(calls[1],calls[2])
cwd+='/other'
await handlers['command.run']($,{args:''})
assert.equal(calls.length,3)
console.log('/invoice OK ｜ 補足なし・繰り返し・保留・別フォルダ')

