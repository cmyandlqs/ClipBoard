type StartupToggleProps = {
  enabled: boolean
  loading: boolean
  onToggle: () => void | Promise<void>
}

export function StartupToggle({
  enabled,
  loading,
  onToggle,
}: StartupToggleProps) {
  return (
    <section className="startup-toggle">
      <div>
        <p className="startup-toggle__label">开机启动</p>
        <span>{enabled ? '已在 Windows 登录后自动启动' : '默认关闭，按需开启即可'}</span>
      </div>

      <button type="button" onClick={() => void onToggle()} disabled={loading}>
        {loading ? '保存中...' : enabled ? '关闭' : '开启'}
      </button>
    </section>
  )
}
