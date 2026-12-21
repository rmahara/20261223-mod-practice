// 発展課題。現行処理をそのまま呼んでいます。比較教材とは別にこのファイルだけを変更します。
import {setup,openOrder,saveOrder} from './system.mjs'
export function prepare(db){setup(db)}
export function read(db){return openOrder(db)}
export function write(db,form){saveOrder(db,form);return true}
