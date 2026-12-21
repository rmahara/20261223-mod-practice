import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {prepare,read,write} from './check.mjs'
const db=new DatabaseSync(':memory:')
try{
  prepare(db)
  const a=read(db),b=read(db)
  assert.equal(write(db,{...a,boxes:12}),true)
  assert.equal(write(db,{...b,delivery:'午後'}),false,'古い画面から保存したときは false を返す')
  assert.equal(read(db).boxes,12)
  assert.equal(read(db).delivery,'午前')
  assert.equal(write(db,{...read(db),delivery:'午後'}),true)
  assert.equal(read(db).boxes,12)
  assert.equal(read(db).delivery,'午後')
  console.log('古い画面からの更新を検出し、再保存できました')
}finally{db.close()}
