// MOD が質問の上に表示する説明。演習では mod/coach.js のこの部分を変更します。
const guide = {
  ask:'同じ注文を2人が直すとき、いつ確認しますか？',
  optimistic:'楽観：2人とも入力し、保存時に確認',
  pessimistic:'悲観：先に開いた人だけが編集',
  check:'待つのと入力し直すのは、どちらが困りますか？'
}
const here=async $=>(await $.session.cwd()).replaceAll('\\','/')===lab.root.replaceAll('\\','/')
const choices=['楽観的排他制御','悲観的排他制御','まだ決められない']
const question='注文編集の排他制御は、どちらで実装しますか？'
const seen=new Set()
const bank=[
 ['技術負債を減らすには何を残す？','2人の上書きを再現するテスト','最初の画面だけ','再発を検出するには2人の保存順も再現します。'],
 ['認知負債を減らすため、編集中の人をどこに表示する？','担当者の記憶に任せる','注文の編集画面','誰が編集しているかをその場で確認できます。'],
 ['理解負債を減らそう。なぜ10箱に戻った？','古い画面を丸ごと保存した','配送時間を変えると数量も変わる','鈴木さんの画面に古い数量が残っていたためです。']
]
export function register(on){
  on('session.start',async($,e,next)=>{
    if(await here($))await $.command.register({name:'locking',description:'注文の同時編集を体験して排他制御を選ぶ',argumentHint:'[plain]'})
    return next(e)
  })
  on('command.run',{command:'locking'},async($,e)=>{
    if(!(await here($)))return {text:'演習フォルダの直下で実行してください。'}
    const arg=(e.args??'').trim()
    if(arg&&arg!=='plain')return {text:'/locking または /locking plain を入力してください。'}
    try{
      if(!arg){
        const review=await $.ui.ask('【比較資料】2人で同じ注文を編集すると、何が起きますか？',{
          header:'資料を先に確認',options:['3つの結果を確認した','今は保留する']})
        if(review!=='3つの結果を確認した')return {text:'保留しました。/locking で再開できます。'}
        const status=await $.fs.read('.session/review.txt')
        if(status!=='ready')return {text:'まだ選ぶ必要はありません。'+lab.url+'/compare.html で現状・楽観・悲観を最後まで試し、/locking をもう一度実行してください。'}
      }
      const answer=await $.ui.ask((arg?'【補足なし】':'')+question,{header:'注文の編集',options:choices})
      if(arg)return {text:'質問の体験だけで、方式は確定していません。次は /locking で資料を確認してください。'}
      const text=answer===choices[0]?'楽観的排他制御を選びました。保存できなかったとき、入力を残し、最新の内容と見比べられるようにするか相談しましょう。':
        answer===choices[1]?'悲観的排他制御を選びました。編集中の人が席を外したとき、いつ誰が解除するか相談しましょう。':
        '保留しました。営業と配送の担当者に、同時編集の頻度と、待ち時間や再入力で困る場面を聞きましょう。'
      return {text:text+'\n演習用の回答です。実装や注文データは変更していません。'}
    }catch{return {text:'回答を中断しました。start.bat で起動した対話画面で /locking を再実行できます。'}}
  })
  on('ui.render',{component:'AskUserQuestion'},async($,e,next)=>{
    const original=await next(e)
    if(!(await here($))||e.props.questions.length!==1)return original
    const q=e.props.questions[0]
    const text=q?.question||''
    if(text.startsWith('【補足なし】'))return original
    const review=text.startsWith('【比較資料】')
    const labels=(q?.options||[]).map(o=>o.label).join(' ')
    if(!review&&(!/注文|受注/.test(text)||!/楽観/.test(labels)||!/悲観/.test(labels)))return original
    const {Box,Text,Image,Link}=$.ui.resolve(e)
    const line=s=>Text({children:[s]})
    const links=Text({children:[Link({href:lab.url+'/compare.html',label:'3つの例を試す'}),'  ',Link({href:lab.url+'/choices.mp4',label:'動画を見る'})]})
    const help=review?[line('「3つの例を試す」を開き、最後まで進めてください。'),
      line('配送時間だけを変えたのに、12箱が10箱に戻りました。'),
      Image({source:{png:lab.png},columns:36,rows:4,alt:'営業は12箱、配送の画面は10箱のまま'}),links]:
      [line(guide.ask),line(guide.optimistic),line(guide.pessimistic),line(guide.check),links]
    return Box({flexDirection:'column',children:[...help,original]})
  })
  on('turn.complete',async($,e,next)=>{
    const result=await next(e)
    if(e.agentId||e.reason!=='answer'||!e.answer.trimEnd().endsWith('【上書き防止完成】')||seen.has(e.turnId)||!(await here($)))return result
    seen.add(e.turnId)
    if(lab.mode==='miss'||(lab.mode==='normal'&&Math.random()>=1/3))return result
    const i=Math.floor(Math.random()*bank.length)
    const [title,a,b,why]=bank[i]
    try {
      const choice=await $.ui.ask(title,[a,b,'今回はパス'])
      if(choice===a||choice===b)$.ui.toast((choice===(i===1?b:a)?'正解！ ':'答えは「'+(i===1?b:a)+'」。')+why)
    }catch{}
    return result
  })
}
