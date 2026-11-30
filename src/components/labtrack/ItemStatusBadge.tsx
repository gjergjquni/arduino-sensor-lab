import { useLabTrack } from '../../hooks/useLabTrack'
import { getPerson } from '../../data/labtrack/people'
import { openLoanFor } from '../../lib/labtrack'

export function ItemStatusBadge({ equipmentId }: { equipmentId: string }) {
  const { loans, t } = useLabTrack()
  const loan = openLoanFor(loans, equipmentId)

  if (!loan) return <span className="lt-status lt-status-lab">{t('status_in_lab')}</span>
  if (loan.status === 'awaiting_scan') {
    return <span className="lt-status lt-status-wait">{t('status_awaiting')}</span>
  }
  const name = getPerson(loan.studentId)?.name ?? '?'
  return (
    <span className={`lt-status ${loan.overdue ? 'lt-status-late' : 'lt-status-loan'}`}>
      {loan.overdue ? `${t('status_overdue')} · ${name}` : t('status_on_loan', { name })}
    </span>
  )
}
