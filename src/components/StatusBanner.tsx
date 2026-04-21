type StatusBannerProps = {
  tone?: 'info' | 'error'
  message: string
}

export function StatusBanner({
  tone = 'info',
  message,
}: StatusBannerProps) {
  return (
    <div
      className={tone === 'error' ? 'status-banner status-banner--error' : 'status-banner'}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {message}
    </div>
  )
}
