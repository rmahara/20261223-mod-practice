import {test,expect} from 'claude-code/testing'
for(const surface of ['terminal','desktop'] as const){
 for(const scenario of ['review','decision','plain','other folder','other question','multiple']){
  test(surface+' / '+scenario,async ($,on)=>{
   on('session.cwd',()=>({value:ROOT_PATH+(scenario==='other folder'?'/other':'')}))
   const q={question:'注文編集の排他制御はどちらにしますか？',options:[{label:'楽観的排他制御'},{label:'悲観的排他制御'}]}
   if(scenario==='other question')q.question='好きな色は？'
   if(scenario==='review')q.question='【比較資料】2人で編集すると？'
   if(scenario==='plain')q.question='【補足なし】'+q.question
   const ui=await $.ui.mount({plugin:'decision-guide',surface,component:'AskUserQuestion',props:{tool:'AskUserQuestion',questions:scenario==='multiple'?[q,q]:[q]}})
   if(scenario==='review')expect(await ui.find({type:'Image'})).toBeDefined()
   if(scenario==='decision')expect(await ui.find({type:'Text',text:/保存/})).toBeDefined()
   expect((await ui.findAll({type:'Link'})).length).toBe(['review','decision'].includes(scenario)?2:0)
   await ui.unmount()
  })
 }
}
for(const args of ['', 'plain']){
 test('locking '+args+' asks once',async ($,on)=>{
   on('session.cwd',()=>({value:ROOT_PATH}))
   const calls:any[]=[]
   on('tool.call',{tool:'AskUserQuestion'},(api,e)=>{
     calls.push(e)
     return {deny:'Test intercepted this question'}
   })
   await $.command.run({command:'locking',args})
   expect(calls.length).toBe(1)
   const q=calls[0].questions[0]
   expect(q.question.startsWith(args?'【補足なし】':'【比較資料】')).toBe(true)
 })
}
