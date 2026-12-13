import { useEffect, useState } from "react"

import { useNavigate } from "react-router-dom"

import { useAuth } from "../context/authContext"

import { getClientDashboard } from "../services/dashboardService"

import { getErrorMessage } from "../services/api"

import StatusBadge from "../components/StatusBadge"

import { LoadingState, EmptyState, ErrorState } from "../components/PageState"

import { INTERVENTION_STATUSES, STATUS_LABELS, formatDate, formatPersonName } from "../utils/interventions"

// Values accepted by GET /api/dashboard/client?period=
const PERIODS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' }
]

export default function ClientDash() {

  const { user } = useAuth()

  const navigate = useNavigate()

  const [period, setPeriod] = useState('30d')

  const [reloadKey, setReloadKey] = useState(0)

  const [dashboard, setDashboard] = useState(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  useEffect(() => {

    // Ignore responses from a previous period if the user switched quickly
    let ignore = false

    getClientDashboard(period)
      .then((body) => {
        if (ignore) return
        setDashboard(body.data)
        setError('')
      })
      .catch((err) => {
        if (ignore) return
        setError(getErrorMessage(err, 'Unable to load dashboard statistics.'))
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => { ignore = true }

  }, [period, reloadKey])

  const changePeriod = (value) => {
    if (value === period) return
    setLoading(true)
    setPeriod(value)
  }

  const retry = () => {
    setLoading(true)
    setError('')
    setReloadKey((key) => key + 1)
  }

  const periodLabel = PERIODS.find((p) => p.value === period)?.label.toLowerCase()

  return (
    <>
      <header className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome back{user?.firstName ? `, ${user.firstName}` : ''}. Here is an overview of your interventions
            {period === 'all' ? ' since the beginning.' : ` over the last ${periodLabel}.`}
          </p>
        </div>

        <div className="period-selector" role="group" aria-label="Statistics period">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              className={p.value === period ? 'selected' : ''}
              aria-pressed={p.value === period}
              onClick={() => changePeriod(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {error && <ErrorState message={error} onRetry={retry} />}

      {!error && !dashboard && loading && <LoadingState message="Loading dashboard…" />}

      {!error && dashboard && (
        <div className={loading ? 'dashboard-content is-refreshing' : 'dashboard-content'} aria-busy={loading}>
          <DashboardStats dashboard={dashboard} />

          <section className="dashboard-middle">
            <SectorTable sectors={dashboard.sectors} />
            <StatusDistribution distribution={dashboard.statusDistribution} total={dashboard.totals.total} />
          </section>

          <RecentInterventions
            interventions={dashboard.recentInterventions}
            onViewAll={() => navigate('/client/interventions')}
          />
        </div>
      )}
    </>
  )
}

function DashboardStats({ dashboard }) {

  const { totals, averageResolutionHours } = dashboard

  return (
    <section className="dashboard-stats">
      <div className="average-card">
        <span className="stat-label">Average resolution time</span>
        <div className="average-value">
          {averageResolutionHours ?? '—'}
          {averageResolutionHours != null && <span>h</span>}
        </div>
        <p>
          {totals.completed > 0
            ? `Based on ${totals.completed} completed intervention${totals.completed > 1 ? 's' : ''}`
            : 'No completed interventions in this period'}
        </p>
      </div>

      <div className="stats-overview">
        <div className="overview-item">
          <span className="stat-label">Total interventions</span>
          <strong>{totals.total}</strong>
          <span className="stat-description">Requested in this period</span>
        </div>

        <div className="overview-item">
          <span className="stat-label">Completed</span>
          <strong>{totals.completed}</strong>
          <span className="stat-description">Resolved by a technician</span>
        </div>

        <div className="overview-item">
          <span className="stat-label">Active</span>
          <strong>{totals.active}</strong>
          <span className="stat-description">
            Assigned or in progress
            {totals.available > 0 && ` · ${totals.available} awaiting a technician`}
          </span>
        </div>
      </div>
    </section>
  )
}

function SectorTable({ sectors }) {

  return (
    <div className="dashboard-card">
      <h2>Statistics by sector</h2>

      {sectors.length === 0 ? (
        <EmptyState message="No interventions in this period." />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Sector</th>
                <th>Total</th>
                <th>Active</th>
                <th>Completed</th>
                <th>Completion</th>
              </tr>
            </thead>
            <tbody>
              {sectors.map((sector) => {
                const rate = sector.total ? Math.round((sector.completed / sector.total) * 100) : 0

                return (
                  <tr key={sector.secteurId}>
                    <td>
                      <strong>{sector.libelle}</strong>
                      <span className="sector-code">{sector.code}</span>
                    </td>
                    <td>{sector.total}</td>
                    <td>{sector.active}</td>
                    <td>{sector.completed}</td>
                    <td>
                      <div className="progress-cell">
                        <div className="progress-track" aria-hidden="true">
                          <div className="progress-fill" style={{ width: `${rate}%` }} />
                        </div>
                        <span className="muted">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function StatusDistribution({ distribution, total }) {

  return (
    <div className="dashboard-card">
      <h2>Status distribution</h2>

      {total === 0 ? (
        <EmptyState message="No interventions in this period." />
      ) : (
        <>
          <div className="status-distribution" role="img" aria-label="Intervention status distribution">
            {INTERVENTION_STATUSES.filter((status) => distribution[status] > 0).map((status) => (
              <div
                key={status}
                className={`distribution-segment ${status}`}
                style={{ flexGrow: distribution[status] }}
                title={`${STATUS_LABELS[status]}: ${distribution[status]}`}
              />
            ))}
          </div>

          <div className="status-legend">
            {INTERVENTION_STATUSES.map((status) => (
              <div className="legend-item" key={status}>
                <div>
                  <span className={`legend-dot ${status}`} />
                  {STATUS_LABELS[status]}
                </div>
                <b>
                  {distribution[status]}
                  <span className="muted"> · {Math.round((distribution[status] / total) * 100)}%</span>
                </b>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function RecentInterventions({ interventions, onViewAll }) {

  return (
    <section className="dashboard-card recent-card">
      <div className="section-heading">
        <h2>Recent interventions</h2>
        <button type="button" className="view-all-button" onClick={onViewAll}>
          View all →
        </button>
      </div>

      {interventions.length === 0 ? (
        <EmptyState message="No interventions requested in this period." />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Intervention</th>
                <th>Site</th>
                <th>Sector</th>
                <th>Technician</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {interventions.map((intervention) => (
                <tr key={intervention._id}>
                  <td><strong>{intervention.titre}</strong></td>
                  <td>{intervention.site?.nom ?? '—'}</td>
                  <td>{intervention.secteur?.libelle ?? '—'}</td>
                  <td className={intervention.technician ? '' : 'muted'}>
                    {formatPersonName(intervention.technician) ?? 'Not assigned'}
                  </td>
                  <td><StatusBadge status={intervention.status} /></td>
                  <td>{formatDate(intervention.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
