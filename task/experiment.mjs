import {DatabaseSync} from 'node:sqlite'
import {setup,openOrder,saveOrder} from './system.mjs'

// 1回の体験ごとに独立したローカルDBを作る。各人の画面は読み込み時点のコピー。
export function experiment(mode){
  if(!['none','optimistic','pessimistic'].includes(mode))throw Error('unknown mode')
  const db=new DatabaseSync(':memory:')
  setup(db)
  if(mode==='optimistic') db.exec('ALTER TABLE orders ADD COLUMN revision INTEGER NOT NULL DEFAULT 1')
  if(mode==='pessimistic') db.exec('CREATE TABLE editing(orderId INTEGER PRIMARY KEY, editor TEXT)')
  function open(editor){
    if(mode==='pessimistic'&&!db.prepare('INSERT OR IGNORE INTO editing VALUES(42,?)').run(editor).changes) return null
    return openOrder(db)
  }
  function save(editor,form){
    if(mode==='optimistic')return !!db.prepare('UPDATE orders SET boxes=?,delivery=?,revision=revision+1 WHERE id=? AND revision=?')
      .run(form.boxes,form.delivery,form.id,form.revision).changes
    if(mode==='pessimistic'&&!db.prepare('SELECT 1 FROM editing WHERE orderId=? AND editor=?').get(form.id,editor))return false
    saveOrder(db,form)
    if(mode==='pessimistic')db.prepare('DELETE FROM editing WHERE orderId=? AND editor=?').run(form.id,editor)
    return true
  }
  const frames=[]
  let a=null,b=null
  function frame(title,note,sa,sb,button){
    frames.push({title,note,sa,sb,button,a:a&&{...a},b:b&&{...b},db:{...openOrder(db)}})
  }
  try {
    a=open('佐藤')
    frame('佐藤さんが注文を開きました','佐藤さんは数量を12箱に、鈴木さんは配送時間を午後に変更する予定です。','編集開始','まだ開いていません','鈴木さんも同じ注文を開く')
    b=open('鈴木')
    const wait=!b
    frame(wait?'鈴木さんは、まだ入力できません':'2人とも同じ注文を開きました',wait?'先に開いた佐藤さんが編集権を持っています。鈴木さんは解除されるまで待ちます。':'画面には2人とも「10箱・午前」と表示されています。','編集中',wait?'佐藤さんの編集待ち':'編集中','佐藤さんが12箱に変更して保存')
    a.boxes=12
    if(!save('佐藤',a))throw Error('first save failed')
    frame('佐藤さんが12箱で保存しました',wait?'編集権が空きました。鈴木さんは今から最新の注文を開けます。':'保存先は12箱です。鈴木さんが開いたままの画面には、まだ10箱と表示されています。','保存済み',wait?'編集を始められます':'古い画面のまま',wait?'鈴木さんが開き直して午後に変更':'鈴木さんが午後に変更')
    if(wait)b=open('鈴木')
    b.delivery='午後'
    frame('鈴木さんが配送時間だけを変更しました','このまま保存すると、注文は何箱になるでしょう？','保存済み','未保存','鈴木さんが保存')
    const ok=save('鈴木',b)
    if(mode==='none'){
      frame('12箱のはずが、10箱に戻りました','鈴木さんは数量に触れていません。画面に残っていた古い数量も一緒に保存したため、佐藤さんの変更が消えました。','先に保存','後から保存',null)
    }else if(!ok){
      frame('保存を止めて、変更を知らせました','鈴木さんが開いた後に佐藤さんが更新しています。午後という入力を控え、最新の12箱を確認してから反映します。','保存済み','保存できませんでした','12箱を確認して午後を反映し、再保存')
      const requested=b.delivery
      b=open('鈴木')
      b.delivery=requested
      if(!save('鈴木',b))throw Error('retry failed')
      frame('12箱のまま、午後に変更できました','2人は同時に入力できました。今回は保存時に変更が重なり、鈴木さんが内容を確認し直しました。','保存済み','確認して再保存',null)
    }else if(wait){
      frame('12箱のまま、午後に変更できました','鈴木さんは最初に待ったので、最新の12箱を見て入力し、一度で保存できました。','保存済み','保存済み',null)
    }else throw Error('comparison did not detect conflict')
    return frames
  }finally{db.close()}
}
export const modes=['none','optimistic','pessimistic']
