import {readFileSync,writeFileSync,mkdirSync,realpathSync,existsSync,copyFileSync,constants,lstatSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=realpathSync(fileURLToPath(new URL('.',import.meta.url)))
const gitRoot=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim()
if(realpathSync('.')!==root || realpathSync(gitRoot)!==root)
  throw Error('20261223-mod-practice を git clone し、その直下で実行してください')
const mode=process.argv[2]??'normal'
if(!['normal','hit','miss'].includes(mode)) throw Error('normal / hit / miss')
const out=join(root,'.session')
for(const dir of [join(root,'mod'),out,join(out,'.claude-plugin'),join(out,'hooks')]){
  mkdirSync(dir,{recursive:true})
  if(realpathSync(dir)!==dir) throw Error('作成先が異なります')
}
if(existsSync('mod/coach.js')&&readFileSync('mod/coach.js','utf8').includes("command:'invoice'")) throw Error('前の課題の MOD が残っています。reset.bat の 2 で退避してください。')
if(!existsSync('mod/coach.js'))copyFileSync('coach.js','mod/coach.js',constants.COPYFILE_EXCL)
if(realpathSync('mod/coach.js')!==join(root,'mod','coach.js'))throw Error('MOD の参照先が異なります')
function write(file,data){
  const path=join(out,file)
  const stat=lstatSync(path,{throwIfNoEntry:false})
  if(stat&&(!stat.isFile()||stat.nlink!==1))throw Error('生成先を確認してください')
  writeFileSync(path,data)
}
write('review.txt','pending')
const json=(file,data)=>write(file,JSON.stringify(data,null,2))
json('.claude-plugin/plugin.json',{name:'decision-guide',version:'2.0.0',description:'業務の判断を助ける質問ガイド'})
json('hooks/hooks.json',{modules:['./register.js']})
const config={root,mode,url:'http://localhost:41223',png:readFileSync('task/choices.png','base64')}
write('guide.test.ts',readFileSync('guide.test.ts','utf8').replaceAll('ROOT_PATH',()=>JSON.stringify(root)))
write('hooks/register.js','const lab = '+JSON.stringify(config)+'\n'+readFileSync('mod/coach.js','utf8'))
console.log('decision-guide / '+mode+' / '+root)


