import {test,expect} from 'claude-code/testing'
for(const surface of ['terminal','desktop'] as const){
 for(const scenario of ['invoice','plain','other folder','other question','custom','multiple']){
  test(surface+' / '+scenario,async ($,on)=>{
   on('session.cwd',()=>({value:ROOT_PATH+(scenario==='other folder'?'/other':'')}))
   const q={question:'請求書の再発行時、宛名の取得方式はどうしますか？',options:[{label:'顧客マスタ参照'},{label:'スナップショット保存'}]}
   if(scenario==='other question')q.question='好きな色は？'
   if(scenario==='plain')q.question='【補足なし】'+q.question
   if(scenario==='custom')Object.assign(q,{question:'【判断相談】同時編集は？',options:[{label:'後勝ち',description:'前の変更が消える'},{label:'楽観ロック',description:'保存前に再確認する'}]})
   const ui=await $.ui.mount({plugin:'decision-guide',surface,component:'AskUserQuestion',props:{tool:'AskUserQuestion',questions:scenario==='multiple'?[q,q]:[q]}})
   if(scenario==='invoice'){
     expect(await ui.find({type:'Image'})).toBeDefined()
     expect((await ui.findAll({type:'Link'})).length).toBe(2)
     expect(await ui.find({type:'Text',text:/経理/})).toBeDefined()
   }else{
     expect(await ui.find({type:'Image'})).toBeUndefined()
     if(scenario==='custom')expect(await ui.find({type:'Text',text:/前の変更が消える/})).toBeDefined()
     else expect(await ui.find({type:'Text',text:/経理/})).toBeUndefined()
   }
   await ui.unmount()
  })
 }
}
for(const args of ['', 'plain']){
 test('invoice '+args+' calls AskUserQuestion once',async ($,on)=>{
   on('session.cwd',()=>({value:ROOT_PATH}))
   const calls:any[]=[]
   on('tool.call',{tool:'AskUserQuestion'},(api,e)=>{
     calls.push(e)
     return {deny:'Test intercepted this question'}
   })
   await $.command.run({command:'invoice',args})
   expect(calls.length).toBe(1)
   const q=calls[0].questions[0]
   expect(q.question.startsWith('【補足なし】')).toBe(args==='plain')
   expect(q.options.map(o=>o.label)).toEqual(['顧客マスタ参照','スナップショット保存','今は決められない'])
 })
}
