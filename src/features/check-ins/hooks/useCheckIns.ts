import { useQuery } from '@tanstack/react-query';
import { fetchCheckIns } from '../api/check-ins.api';
import { checkInKeys } from '../api/check-in.keys';

export function useCheckIns(goalId: string, month: string) {
  return useQuery({
    queryKey: checkInKeys.list(goalId, month),
    queryFn: () => fetchCheckIns(goalId, month),
  });
}
