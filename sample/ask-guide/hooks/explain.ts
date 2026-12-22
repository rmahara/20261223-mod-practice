// 説明 HTML を作るためのプロンプト組み立てと、返ってきた HTML の後処理（エンジンを呼ばない純粋な関数）

// 会話の流れとして渡すメッセージの数と、1件あたりの最大文字数
export const CONTEXT_MESSAGES = 12
const MAX_MESSAGE_CHARS = 2000

// 外部への通信とスクリプトを止める。説明に会話の内容が入るので、ページから外へ送れないようにする
const CONTENT_SECURITY_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"
const CSP_META = `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}">`

export const SYSTEM_PROMPT = [
  'あなたは、AI アシスタントが利用者に出した選択式の質問を、利用者が判断しやすいように説明するページを作る。',
  '利用者は質問の背景や専門用語が分からず、どれを選べばよいか迷っている。',
  '',
  '出力は1つの完結した HTML 文書だけにする。前置きや説明文、コードフェンスは付けない。',
  '- 日本語で書く。専門用語には短い言い換えを添える',
  '- 図は <svg> をページに直接書く。外部の画像・フォント・CSS・スクリプトは使わない。<script> は書かない',
  '- CSS は <style> に書く。スマホ幅でも読めるようにし、ライトとダークの両方で読める配色にする',
  '',
  'ページの構成（質問が複数あれば、質問ごとに繰り返す）:',
  '1. 何を聞かれているか: 一言で言い換える。なぜ今それを決める必要があるのかを会話の流れから説明する',
  '2. 図: 選択肢ごとに何が起きるかの流れ図や比較図を SVG で描く',
  '3. 選択肢ごとのカード: 選ぶと何が起きるか、良い点、気をつける点、向いている人や場面',
  '4. 比較表: 選択肢を並べて、手間・リスク・後から変えやすいか などの観点で比べる',
  '5. 判断のヒント: ラベルに (Recommended) や「おすすめ」が付いた選択肢があれば、その理由を会話から読み取って説明する。迷ったときの決め方を示す',
  '',
  '会話の流れにない事実は作らない。分からないことは「会話からは分かりません」と書く。',
].join('\n')

export type ContextMessage = { role: string; text: string }

const clip = (text: string): string =>
  text.length > MAX_MESSAGE_CHARS ? `${text.slice(0, MAX_MESSAGE_CHARS)}…（以下略）` : text

// 会話の流れと質問から、モデルに渡すプロンプトを作る
export const buildPrompt = (messages: readonly ContextMessage[], questions: readonly unknown[]): string => {
  const transcript = messages
    .filter(message => message.text.trim() !== '')
    .map(message => `[${message.role === 'user' ? '利用者' : 'アシスタント'}]\n${clip(message.text)}`)
    .join('\n\n')

  return [
    '<会話の流れ>',
    transcript || '（会話の記録はありません）',
    '</会話の流れ>',
    '',
    '<質問>',
    JSON.stringify(questions, null, 2),
    '</質問>',
    '',
    'この質問を説明する HTML 文書を出力してください。',
  ].join('\n')
}

// モデルの返事から HTML 文書を取り出す。HTML が見つからなければ undefined
export const extractHtml = (reply: string): string | undefined => {
  const fenced = /```(?:html)?\s*([\s\S]*?)```/i.exec(reply)
  const body = (fenced?.[1] ?? reply).trim()
  const start = body.search(/<!doctype html|<html/i)
  return start < 0 ? undefined : body.slice(start)
}

// 外部通信とスクリプトを止める CSP を <head> の先頭に差し込む
export const withContentSecurityPolicy = (html: string): string => {
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, match => `${match}\n${CSP_META}`)
  }
  return html.replace(/<html[^>]*>/i, match => `${match}\n<head>${CSP_META}</head>`)
}

// 保存するファイル名。時刻で並ぶようにする
export const fileNameFor = (epochMs: number): string => {
  const stamp = new Date(epochMs).toISOString().replace(/[:.]/g, '-')
  return `explain-${stamp}.html`
}

// OS ごとに「既定のアプリで開く」コマンドを作る
export const openCommand = (sysname: string, path: string): string[] => {
  if (sysname.startsWith('Windows')) return ['explorer.exe', path.split('/').join(String.fromCharCode(92))]
  if (sysname === 'Darwin') return ['open', path]
  return ['xdg-open', path]
}
