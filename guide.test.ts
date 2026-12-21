import {test,expect} from 'claude-code/testing'
for(const args of ['','csv','plain']){
 test('sample question '+args,async ($,on)=>{
   on('session.cwd',()=>({value:ROOT_PATH}))
   const calls:any[]=[]
   on('tool.call',{tool:'AskUserQuestion'},(api,e)=>{
     calls.push(e)
     return {deny:'Test intercepted this question'}
   })
   await $.command.run({command:'locking',args})
   expect(calls.length).toBe(1)
   const q=calls[0].questions[0]
   expect(q.question.includes(args==='plain'?'【補足なし】':args==='csv'?'CSV':'SQLite')).toBe(true)
 })
}
