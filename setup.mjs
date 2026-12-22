// sample: 完成例の MOD を使う　reset: 注文アプリを最初に戻し、作った MOD を外す（どちらも今の内容は退避する）
import {execFileSync} from 'node:child_process'
import {cpSync, existsSync, mkdirSync, readdirSync, renameSync} from 'node:fs'
import {join} from 'node:path'

const mode = process.argv[2]
if (!['sample', 'reset'].includes(mode)) throw Error('sample か reset を指定してください')
process.chdir(import.meta.dirname)
const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()
const skills = join('.claude', 'skills')
const backup = join(git('rev-parse', '--absolute-git-dir'), 'practice-backups', new Date().toISOString().replace(/[:.]/g, '-'))
mkdirSync(backup, {recursive: true})

// 名前に関係なく、MOD（plugin.json があるフォルダ）を外す。html-plan などのスキルは残す
const mods = existsSync(skills) ? readdirSync(skills).filter(name => existsSync(join(skills, name, '.claude-plugin', 'plugin.json'))) : []
for (const name of mods) renameSync(join(skills, name), join(backup, name))
if (mode === 'sample') {
  cpSync(join('sample', 'ask-guide'), join(skills, 'ask-guide'), {recursive: true})
  console.log('完成例の MOD を入れました。')
} else {
  cpSync('app', join(backup, 'app'), {recursive: true})
  cpSync('TASKS.md', join(backup, 'TASKS.md'))
  git('restore', '--source=HEAD', '--staged', '--worktree', '--', 'app', 'TASKS.md')
  console.log('注文アプリを最初に戻し、MOD を外しました。')
}
console.log('前の内容: ' + backup + '\nClaude で /clear、/reload-plugins の順に送ってください。')
