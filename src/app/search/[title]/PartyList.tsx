import type { Game } from '@/types/schema';

export default function PartyList({ gameId }: { gameId: Game['id'] }) {
  return (
    <div className="grid gap-4">
      {/* パーティカードをここに並べていく */}
      <p className="text-white">パーティ一覧（{gameId}）</p>
    </div>
  );
}