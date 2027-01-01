import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { startAttempt } from '../../shared/api/endpoints'

export function useStartAttempt() {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: startAttempt,
    onSuccess: (attempt) => navigate(`/attempts/${attempt.id}`),
  })
}
