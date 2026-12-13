import { STATUS_CSS_KEY, STATUS_LABELS } from "../utils/interventions"

export default function StatusBadge({ status }) {

    const modifier = STATUS_CSS_KEY[status] ?? status

    return (
        <span className={`status-badge ${modifier}`}>
            <span className="status-dot" />
            {STATUS_LABELS[status] ?? status}
        </span>
    )
}
