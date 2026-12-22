/** 質問1つ分の説明づくりの状態 */
export type ExplainStatus = 'idle' | 'working' | 'done' | 'failed'

declare module 'claude-code' {
  interface PluginState {
    'ask-guide': {
      /** 質問ダイアログ（tool_use_id）ごとの状態 */
      status: StateFamily<ExplainStatus>
    }
  }
}
