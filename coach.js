// 質問を補足する文と、発展課題のクイズ。設定や回答は書き換えない。
const guide = {
  ask: '社名が変わったら、再発行する請求書の宛名も変えますか？',
  live: '顧客マスタ参照なら、今の社名です。',
  saved: 'スナップショットなら、発行時の社名です。',
  check: '迷ったら保留して経理に確認。'
}
const bank = [
  ['技術負債を防ぐために残すものは？','改名後の再発行テスト','初回の画面だけ','改名した後の再発行で違いが出ます。'],
  ['認知負債を減らすには、宛名の基準をどこに示す？','担当者の記憶だけ','再発行の画面','選ぶときに業務ルールを確認できます。'],
  ['理解負債を減らそう。発行時の宛名を再現するには？','発行時の名前を保存する','現在の名前だけを見る','後で改名しても過去の名前を参照できます。']
]
const seen = new Set()
const here = async $ => (await $.session.cwd()).replaceAll('\\','/') === lab.root.replaceAll('\\','/')
export function register(on) {
  on('session.start',async ($,e,next)=>{
    if(await here($)) await $.command.register({
      name:'invoice',description:'請求書の再発行について質問する。plain で補足なし',
      argumentHint:'[plain]'
    })
    return next(e)
  })
  on('command.run',{command:'invoice'},async ($,e)=>{
    if(!(await here($))) return {text:'演習フォルダの直下で実行してください。'}
    const arg=(e.args??'').trim()
    if(arg && arg!=='plain') return {text:'/invoice または /invoice plain を入力してください。'}
    try {
      const question=(arg?'【補足なし】':'')+'請求書の再発行時、宛名の取得方式はどうしますか？'
      const answer=await $.ui.ask(question,{
        header:'請求書の宛名',options:['顧客マスタ参照','スナップショット保存','今は決められない']
      })
      const message=answer==='顧客マスタ参照'?'現在の台帳の「青葉工業」が宛名になります。':
        answer==='スナップショット保存'?'発行時の控えがあれば「青葉商店」を再現できます。':
        '保留しました。経理に必要な宛名を、開発担当に発行時の控えの有無を確認しましょう。'
      return {text:message+'\n演習のため変更はありません。/invoice で何度でも試せます。'}
    } catch (error) {
      return {text:'質問を終了しました。再試行は /invoice 。画面が出ないときは対話モードと MOD の設定を確認してください。'}
    }
  })
  on('ui.render',{component:'AskUserQuestion'},async ($,e,next)=>{
    const original=await next(e)
    if(!(await here($)) || e.props.questions.length!==1) return original
    const q=e.props.questions[0]
    const question=q?.question??''
    if(question.startsWith('【補足なし】')) return original
    const options=q?.options??[]
    const labels=options.map(o=>o.label).join(' ')
    const invoice=/請求書/.test(question)&&/再発行/.test(question)&&/宛名|社名/.test(question)
      && /マスタ/.test(labels)&&/スナップショット/.test(labels)
    // 他の業務では、Claude が選択肢の説明に書いた影響と確認先を上に出す。
    const custom=question.startsWith('【判断相談】')&&options.length===2&&options.every(o=>o.description)
    if(!invoice&&!custom) return original
    const {Box,Text,Image,Link}=$.ui.resolve(e)
    const line=s=>Text({children:[s]})
    const desk=e.surface!=='terminal'
    let help
    if(invoice){
      help=desk ? [
        line(guide.ask),line(guide.live),line(guide.saved),
        Image({source:{png:lab.png},columns:68,rows:10,alt:'改名後、現在の社名は青葉工業、発行時の社名は青葉商店'}),
        line(guide.check),line('発行時の控えが残っているか、開発担当にも確認します。')
      ] : [line('改名後の再発行、宛名は？'),line('マスタ＝今、保存＝発行時。'),
        Image({source:{png:lab.png},columns:36,rows:4,alt:'今は青葉工業、発行時は青葉商店'}),
        line(guide.check),line('開発担当に控えの有無も確認。')]
      help.push(Text({children:[Link({href:lab.url+'/compare.html',label:'改名を試す'}),'  ',
        Link({href:lab.url+'/choices.mp4',label:'動画を見る'})]}))
    }else{
      help=[line('選ぶと何が変わる？'),...options.map((o,i)=>line((i+1)+'案目：'+(o.description.length>36&&!desk?'選択肢の説明を参照':o.description))),
        line('判断材料が足りなければ保留できます。')]
    }
    return Box({flexDirection:'column',children:[...help,original]})
  })
  on('turn.complete',async ($,e,next)=>{
    const result=await next(e)
    if(e.agentId || e.reason!=='answer' || !e.answer.trimEnd().endsWith('【再発行チェック完成】') ||
       seen.has(e.turnId) || !(await here($))) return result
    seen.add(e.turnId)
    if(lab.mode==='miss'||(lab.mode==='normal' && Math.random()>=1/3)) return result
    const i=Math.floor(Math.random()*bank.length)
    const [title,a,b,why]=bank[i]
    try {
      const choice=await $.ui.ask(title,[a,b,'今回はパス'])
      if(choice===a||choice===b){
        const correct=i===1?b:a
        $.ui.toast((choice===correct?'正解！ ':'答えは「'+correct+'」。')+why)
      }
    } catch { /* 閉じても本来の作業結果を保つ */ }
    return result
  })
}


