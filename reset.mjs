import {execFileSync} from 'node:child_process'
import {copyFileSync,existsSync,lstatSync,mkdirSync,realpathSync,renameSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline/promises'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const root=realpathSync(dirname(fileURLToPath(import.meta.url)))
if(realpathSync('.')!==root || realpathSync(git('rev-parse','--show-toplevel'))!==root)
  throw Error('この教材をクローンしたフォルダの直下で実行してください。')
const base='refs/tags/locking-start'
const targets=['task/check.mjs','task/check.test.mjs']
const verify='task/system.mjs'
git('cat-file','-e',base+':'+verify)
if(git('ls-files','-u')) throw Error('先に Git の競合を解消してください。')
console.log('対象フォルダ：'+root+'\nClaude を /exit で終了してから選んでください。')
console.log('1  課題だけ戻す（作成した MOD は残す）\n2  教材全体を初期状態に戻す（mod と .session も退避して取り除く）')
console.log('0  キャンセル（Enter だけでもキャンセル）')
const rl=createInterface({input:process.stdin,output:process.stdout})
const answer=(await rl.question('番号を入力してください > ')).trim()
rl.close()
const full=answer==='2'
if(!full&&answer!=='1'){console.log('変更しませんでした。');process.exit(0)}
const paths=full?git('ls-tree','-r','--name-only',base).split('\n'):targets
const extra=full?['mod','.session']:['.session/review.txt']
for(const item of [...paths,...extra]){
  let path=root
  for(const part of item.split('/')){
    if(!part||part==='..'||part==='.')throw Error('対象パスを確認してください。')
    path=join(path,part)
    const stat=lstatSync(path,{throwIfNoEntry:false})
    if(stat?.isSymbolicLink())throw Error('リンクは対象外です：'+item)
  }
  if(paths.includes(item)&&existsSync(path)&&!lstatSync(path).isFile())throw Error('対象がファイルではありません：'+item)
}
const id=new Date().toISOString().replace(/[:.]/g,'-')
const backup=join(git('rev-parse','--absolute-git-dir'),'practice-backups',id)
mkdirSync(backup,{recursive:true})
console.log('退避先：'+backup)
// Preserve the staged version separately when it differs from the working copy.
writeFileSync(join(backup,'index.patch'),execFileSync('git',['diff','--binary','--cached',base,'--',...paths],{maxBuffer:32*1024*1024}))
for(const path of paths){
  if(!existsSync(path))continue
  mkdirSync(dirname(join(backup,path)),{recursive:true})
  copyFileSync(path,join(backup,path))
}
for(const path of extra){
  if(!existsSync(path))continue
  mkdirSync(dirname(join(backup,path)),{recursive:true})
  renameSync(path,join(backup,path))
}
git('restore','--source='+base,'--staged','--worktree','--',...paths)
console.log('リセット完了。node start.mjs で新しいセッションを開始してください。')
