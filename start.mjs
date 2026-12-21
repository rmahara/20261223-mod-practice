import './build.mjs'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {experiment,modes} from './task/experiment.mjs'
const files=new Map([['/compare.html','text/html; charset=utf-8'],['/frames.js','text/javascript'],['/choices.mp4','video/mp4']].map(([path,type])=>[path,{type,body:readFileSync('task'+path)}]))
const seen=new Set(),runs=new Map()
const server=createServer(async(req,res)=>{
 const end=(code,data={})=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(data))
 if(req.headers.host!=='localhost:41223')return end(403)
 const item=files.get(req.url)
 if(item&&['GET','HEAD'].includes(req.method)){
   res.writeHead(200,{'Content-Type':item.type,'Content-Length':item.body.length,'Cache-Control':'no-store'})
   return res.end(item.body)
 }
 if(req.method!=='POST'||req.headers.origin!=='http://localhost:41223'||req.headers['x-practice']!=='orders')return end(403)
 try{
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>300)return end(400)}
   const {mode,step}=JSON.parse(body)
   if(!Number.isInteger(mode)||!modes[mode])return end(400)
   if(req.url==='/api/run'){
      const frames=experiment(modes[mode])
      runs.set(mode,frames.length-1)
      return end(200,{frames})
   }
   if(req.url==='/api/seen'&&runs.has(mode)&&step===runs.get(mode)){seen.add(mode);return end(200)}
   if(req.url==='/api/finish'&&seen.size===3){
     writeFileSync('.session/review.txt','ready')
     return end(200)
   }
   return end(409)
 }catch{return end(400)}
})
server.on('error',()=>{console.error('ポート 41223 が使用中です。前の演習を終了してください。');process.exitCode=1})
server.listen(41223,'127.0.0.1',()=>{
  console.log('比較資料 http://localhost:41223/compare.html　Claude で /locking を入力してください。')
  if(process.argv[3]==='preview')return
  const child=spawn('claude',['--plugin-dir','.session'],{stdio:'inherit'})
  function stop(code){server.close();server.closeAllConnections();process.exitCode=code??1}
  child.once('error',()=>{console.error('Claude Code CLI を起動できません。');stop(1)})
  child.once('exit',stop)
})
