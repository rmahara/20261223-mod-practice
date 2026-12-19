import './build.mjs'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
const media=new Map([['/compare.html','text/html; charset=utf-8'],['/choices.mp4','video/mp4']].map(([path,type])=>[path,{type,body:readFileSync('task'+path)}]))
const server=createServer((req,res)=>{
  const item=media.get(req.url)
  if(!item || req.headers.host!=='localhost:41223'||!['GET','HEAD'].includes(req.method)){
    res.writeHead(404).end()
    return
  }
  res.writeHead(200,{'Content-Type':item.type,'Content-Length':item.body.length,'Cache-Control':'no-store'})
  res.end(item.body)
})
server.on('error',()=>{console.error('教材用ポート 41223 が使用中です。前の演習を終了してください。');process.exitCode=1})
server.listen(41223,'127.0.0.1',()=>{
  console.log('教材の HTML と動画をこの PC だけで配信中。Claude を終了すると停止します。')
  if(process.argv[3]==='preview')return
  const child=spawn('claude',['--plugin-dir','.session'],{stdio:'inherit'})
  function stop(code){server.close();server.closeAllConnections();process.exitCode=code??1}
  child.once('error',()=>{console.error('Claude Code CLI を起動できません。');stop(1)})
  child.once('exit',stop)
})
