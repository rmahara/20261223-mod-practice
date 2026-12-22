// 注文アプリ。画面を開いた時点の内容を、そのまま丸ごと保存している（排他制御なし）
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const PORT = Number(process.env.PORT ?? 41224)
const HOST = '127.0.0.1'
const MAX_BODY = 10_000
const firstOrder = {id: 42, customer: '山田工務店', quantity: 10, delivery: '午前'}
let order = firstOrder

function openOrder() {
  return order
}

// TODO: 排他制御（方式は未決定。TASKS.md を参照）
function saveOrder(form) {
  order = {...order, quantity: form.quantity, delivery: form.delivery}
  return order
}

async function readJson(req) {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > MAX_BODY) throw Error('入力が大きすぎます')
  }
  const form = JSON.parse(body)
  if (!Number.isInteger(form.quantity) || form.quantity < 1) throw Error('数量は1以上の整数で入力してください')
  if (!['午前', '午後'].includes(form.delivery)) throw Error('配送時間は午前か午後を選んでください')
  return form
}

const server = createServer(async (req, res) => {
  const send = (code, data, type = 'application/json') => res
    .writeHead(code, {'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store'})
    .end(type === 'application/json' ? JSON.stringify(data) : data)
  if (req.headers.host !== `${HOST}:${PORT}`) return send(403, {error: '開けません'})
  const route = req.method + ' ' + req.url
  if (route === 'GET /') return send(200, readFileSync(fileURLToPath(new URL('index.html', import.meta.url)), 'utf8'), 'text/html')
  if (route === 'GET /order') return send(200, openOrder())
  if (req.method === 'POST' && !req.headers['content-type']?.startsWith('application/json')) return send(415, {error: 'JSON で送ってください'})
  if (route === 'POST /reset') { order = firstOrder; return send(200, order) }
  if (route === 'POST /order') {
    try { return send(200, saveOrder(await readJson(req))) }
    catch (error) { return send(400, {error: error.message}) }
  }
  send(404, {error: '見つかりません'})
})
server.on('error', () => { console.error(`ポート ${PORT} が使われています。前に開いた注文アプリを閉じてください。`); process.exitCode = 1 })
server.listen(PORT, HOST, () => console.log(`注文アプリ: http://${HOST}:${PORT}\n終わるときは、この画面を閉じてください。`))
