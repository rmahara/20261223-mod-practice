import {config} from './build.mjs'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {render} from './page.mjs'
const pages=new Map()
const server=createServer(async(req,res)=>{
 const end=(code,body='')=>res.writeHead(code,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"}).end(body)
 if(req.headers.host!=='127.0.0.1:41223')return end(403)
 if(req.method==='GET'&&pages.has(req.url))return end(200,pages.get(req.url))
 if(req.method!=='POST'||req.headers['x-guide']!==config.token||!/^\/guide\/\d+$/.test(req.url))return end(403)
 try{
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;if(body.length>200000)return end(400)}
   pages.set('/guide/'+config.token+'/'+req.url.split('/').pop(),render(JSON.parse(body)))
   if(pages.size>30)pages.delete(pages.keys().next().value)
   end(200,'OK')
 }catch{end(400)}
})
server.on('error',()=>{console.error('ポート 41223 が使用中です。前の演習を終了してください。');process.exitCode=1})
server.listen(41223,'127.0.0.1',()=>{
  console.log('Claude で /locking または /locking csv を入力してください。')
  const child=spawn('claude',['--plugin-dir','.session'],{stdio:'inherit'})
  function stop(code){server.close();server.closeAllConnections();process.exitCode=code??1}
  child.once('error',()=>{console.error('Claude Code CLI を起動できません。');stop(1)})
  child.once('exit',stop)
})
