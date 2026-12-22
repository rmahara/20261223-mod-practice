import { atom, memberOf, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { ExplainStatus } from '../types'
import {
  CONTEXT_MESSAGES,
  SYSTEM_PROMPT,
  buildPrompt,
  extractHtml,
  fileNameFor,
  openCommand,
  withContentSecurityPolicy,
} from './explain'
import type { ContextMessage } from './explain'

// 説明づくりに使うモデルと上限
const MODEL = 'sonnet'
const MAX_TOKENS = 16_000
const TIMEOUT_MS = 180_000

const status = atom({ plugin: 'ask-guide', key: 'status' } as const, 'idle' as ExplainStatus)

const LABELS: Record<ExplainStatus, string> = {
  idle: '📊 HTML-PLANで説明',
  working: '⏳ 説明を作っています…（30秒〜1分ほど）',
  done: '📊 もう一度開く／作り直す',
  failed: '⚠ 作れませんでした。もう一度試す',
}

async function readContext($: EngineInterface): Promise<ContextMessage[]> {
  const messages = await $.session.messages({ last: CONTEXT_MESSAGES })
  if ('deny' in messages) return []
  return messages.map(message => ({ role: message.role, text: message.text }))
}

async function openInBrowser($: EngineInterface, path: string): Promise<void> {
  const { sysname } = await $.session.machine()
  // explorer.exe は開けたときも終了コード 1 を返すので、起動できたかどうかだけを見る
  await $.process.run(openCommand(sysname, path))
}

// 質問と会話の流れから説明 HTML を作り、保存してブラウザで開く。保存先のパスを返す
async function explain($: EngineInterface, questions: readonly unknown[]): Promise<string> {
  const prompt = buildPrompt(await readContext($), questions)
  const reply = await $.model.complete({
    model: MODEL,
    system: SYSTEM_PROMPT,
    prompt,
    maxTokens: MAX_TOKENS,
    timeoutMs: TIMEOUT_MS,
  })
  if (!reply.isAnswered) {
    throw new Error(`モデルから返事がありませんでした（${reply.reason}）`)
  }
  const html = extractHtml(reply.text)
  if (html === undefined) {
    throw new Error('返事に HTML が含まれていませんでした')
  }

  // local/ は .gitignore で git の管理対象外にしてある
  const path = `${await $.session.root()}/local/${fileNameFor(await $.clock.now())}`
  await $.fs.write(path, withContentSecurityPolicy(html))
  await openInBrowser($, path)
  return path
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

export const register: Register = on => {
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const { Box, Button } = $.ui.resolve(e)
    const current = memberOf(status, e)
    const [dialog, state] = await Promise.all([next(e), read($, current)])
    const questions = e.props.questions

    const onPress = async () => {
      if ((await read($, current)) === 'working') return
      await update($, current, () => 'working')
      try {
        await explain($, questions)
        await update($, current, () => 'done')
      } catch (error: unknown) {
        await update($, current, () => 'failed')
        $.ui.toast(`説明を作れませんでした: ${messageOf(error)}`)
      }
    }

    return (
      <Box flexDirection="column">
        <Button key="explain" label={LABELS[state]} dimColor={state === 'working'} onPress={onPress} />
        {dialog}
      </Box>
    )
  })
}
