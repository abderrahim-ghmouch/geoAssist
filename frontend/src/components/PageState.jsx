// Shared loading / empty / error states used by the client pages

export function LoadingState({ message = 'Loading…' }) {

    return (
        <div className="state-box" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p>{message}</p>
        </div>
    )
}

export function EmptyState({ title, message, action }) {

    return (
        <div className="state-box">
            {title && <b>{title}</b>}
            {message && <p className="muted">{message}</p>}
            {action}
        </div>
    )
}

export function ErrorState({ message, onRetry }) {

    return (
        <div className="state-box state-error" role="alert">
            <b>Something went wrong</b>
            <p>{message}</p>
            {onRetry && (
                <button type="button" className="btn btn-secondary" onClick={onRetry}>
                    Try again
                </button>
            )}
        </div>
    )
}
