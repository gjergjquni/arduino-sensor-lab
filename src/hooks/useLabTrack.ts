import { useContext } from 'react'
import { LabTrackContext, type LabTrackContextValue } from '../components/labtrack/LabTrackProvider'

export function useLabTrack(): LabTrackContextValue {
  const ctx = useContext(LabTrackContext)
  if (!ctx) throw new Error('useLabTrack must be used inside <LabTrackProvider>')
  return ctx
}
