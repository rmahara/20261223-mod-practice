import assert from 'node:assert/strict'
import {reissue} from './check.mjs'
const invoice={issuedTo:'青葉商店'}
for(const name of ['青葉商店','青葉工業']){
  assert.equal(reissue(invoice,{name}),invoice.issuedTo,'発行時の宛名を再現する')
}
console.log('改名前・改名後ともに発行時の宛名で再発行できました')
