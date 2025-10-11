import { useParticipatingPartiesStore } from '@/store/useParticipatingPartiesStore';

/**
 * 参加中パーティを管理するフック（Zustandストアベース）
 * グローバルストアを使用するため、複数コンポーネントで状態を共有
 */
export function useParties() {
  const { parties, loading, error, fetchParties } = useParticipatingPartiesStore();

  return {
    parties,
    loading,
    error,
    refetch: fetchParties
  };
}