'use client';

import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { RoleIcon, ValorantRoleIcon } from '@/components/ui/role-icons';
import type { GameMasterData } from '@/lib/masterData/types';

interface Role {
  id: string;
  gameId: string;
  roleId: string;
  name: string;
  displayOrder: number;
  iconType: string | null;
  iconUrl: string | null;
}

interface RoleSelectionSectionProps {
  gameRoles: Role[];
  selectedUserForRole: 'representative' | `companion-${number}` | null;
  selectedRoles: string[];
  companionRoles: Record<string, string[]>;
  onRoleToggle: (roleId: string) => void;
  onCompanionRoleToggle: (companionIndex: number, roleId: string) => void;
  userName: string;
  gameId: string;
  gameMasterData?: GameMasterData | null;
  hasValidationError?: boolean;
}

export function RoleSelectionSection({
  gameRoles,
  selectedUserForRole,
  selectedRoles,
  companionRoles,
  onRoleToggle,
  onCompanionRoleToggle,
  userName,
  gameId,
  gameMasterData,
  hasValidationError = false
}: RoleSelectionSectionProps) {
  if (gameRoles.length === 0) return null;

  // 選択中のユーザーのロールを取得
  const getSelectedUserRoles = (): string[] => {
    if (selectedUserForRole === 'representative') {
      return selectedRoles;
    }
    if (selectedUserForRole?.startsWith('companion-')) {
      const companionIndex = parseInt(selectedUserForRole.replace('companion-', ''));
      return companionRoles[companionIndex] || selectedRoles;
    }
    return [];
  };

  const currentSelectedRoles = getSelectedUserRoles();

  // ゲーム情報を取得してロールアイコンタイプを判定
  const game = gameMasterData?.games?.find(g => g.id === gameId);
  const isValorant = game?.roleIconType === 'valorant';

  return (
    <div className="mb-6 space-y-3">
      {/* 選択中のユーザー表示 */}
      <div className="text-sm font-medium text-center">
        {selectedUserForRole === 'representative' 
          ? `${userName}の希望ロールを選択` 
          : selectedUserForRole?.startsWith('companion-')
            ? `${userName}の仲間${selectedUserForRole.replace('companion-', '')}の希望ロールを選択`
            : '希望ロールを選択'}
      </div>
      
      <div className={`grid gap-2 ${
        gameRoles.length === 1 ? 'grid-cols-1' :
        gameRoles.length === 2 ? 'grid-cols-2' :
        gameRoles.length === 3 ? 'grid-cols-3' :
        'grid-cols-2'
      } ${currentSelectedRoles.length === 0 && hasValidationError ? 'border border-[hsl(var(--state-error-border))] rounded-lg p-2 bg-[hsl(var(--state-error-bg))]' : ''}`}>
        {gameRoles
          .sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
          .map((role) => {
            const isSelected = currentSelectedRoles.includes(role.roleId);
            return (
              <Badge
                key={role.id}
                variant={isSelected ? "filterSelected" : "filter"}
                className="cursor-pointer px-3 py-2 flex items-center justify-center"
                onClick={() => {
                  if (selectedUserForRole === 'representative') {
                    onRoleToggle(role.roleId);
                  } else if (selectedUserForRole?.startsWith('companion-')) {
                    const companionIndex = parseInt(selectedUserForRole.replace('companion-', ''));
                    onCompanionRoleToggle(companionIndex, role.roleId);
                  }
                }}
              >
                {role.iconType === 'material' || role.iconType === 'svg' ? (
                  isValorant ? (
                    <ValorantRoleIcon 
                      roleId={role.roleId} 
                      size={16}
                      className="mr-1" 
                    />
                  ) : (
                    <RoleIcon 
                      roleId={role.roleId} 
                      size={16}
                      className="mr-1" 
                    />
                  )
                ) : (
                  <Image 
                    src={role.iconUrl || ''} 
                    alt={role.name} 
                    width={16}
                    height={16}
                    className="h-4 w-4 mr-1" 
                  />
                )}
                <span className="text-sm">{role.name}</span>
              </Badge>
            );
          })}
      </div>
      {currentSelectedRoles.length === 0 && hasValidationError && (
        <p className="text-[hsl(var(--state-error))] text-xs text-center">
          希望ロールを最低1つ選択してください
        </p>
      )}
    </div>
  );
}












