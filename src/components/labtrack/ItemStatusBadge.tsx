import { useLabTrack } from '../../hooks/useLabTrack'
import { openLoanFor } from '../../lib/labtrack'

export function ItemStatusBadge({ equipmentId }: { equipmentId: string }) {
  const { loans, t, nameOf } = useLabTrack()
  const loan = openLoanFor(loans, equipmentId)

  if (!loan) return <span className="lt-status lt-status-lab">{t('status_in_lab')}</span>
  if (loan.status === 'awaiting_scan') {
    return <span className="lt-status lt-status-wait">{t('status_awaiting')}</span>
  }
  const name = nameOf(loan.studentId)
  return (
    <span className={`lt-status ${loan.overdue ? 'lt-status-late' : 'lt-status-loan'}`}>
      {loan.overdue ? `${t('status_overdue')} · ${name}` : t('status_on_loan', { name })}
    </span>
  )
}
