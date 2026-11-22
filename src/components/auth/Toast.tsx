type ToastProps = {
  message: string
  aboveFab: boolean
}

export function Toast({ message, aboveFab }: ToastProps) {
  return (
    <div
      className={`app-toast${aboveFab ? ' app-toast--above-fab' : ''}`}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  )
}
