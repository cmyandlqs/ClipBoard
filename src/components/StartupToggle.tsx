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
      </div>

      <button type="button" onClick={() => void onToggle()} disabled={loading}>
        {loading ? '...' : enabled ? '开' : '关'}
      </button>
    </section>
  )
}
