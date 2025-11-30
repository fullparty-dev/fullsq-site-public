'use client';

import { Crown } from 'lucide-react';
import { SmartAvatar } from '@/components/ui/avatar';

interface MemberAvatarProps {
  avatarUrl?: string | null | undefined;
  name: string;
  isCompanion?: boolean | undefined;
  companionIndex?: number | null | undefined;
  isHost?: boolean;
  onClick?: (() => void) | undefined;
  className?: string;
  size?: number;
  displayID?: string; // プロフィールリンク用（仲間の場合は不要）
  showBorder?: boolean; // ボーダーを表示するかどうか
}

export function MemberAvatar({
  avatarUrl,
  name,
  isCompanion = false,
  companionIndex,
  isHost = false,
  onClick,
  className = '',
  size = 40,
  displayID: _displayID,
  showBorder = false
}: MemberAvatarProps) {
  // Tailwindの動的クラス名を避けるため、固定クラスを使用
  const sizeClass = size === 40 ? 'h-10 w-10' : size === 28 ? 'h-7 w-7' : size === 36 ? 'h-9 w-9' : `h-[${size}px] w-[${size}px]`;
  const avatarClassName = `${sizeClass} ${isCompanion ? '' : onClick ? 'cursor-pointer' : ''} ${showBorder ? 'border-2 border-[hsl(var(--ui-white))]' : ''} ${className}`;

  return (
    <div className="relative">
      <SmartAvatar
        src={avatarUrl || null}
        alt={name}
        className={avatarClassName}
        size={size}
        onClick={onClick}
      />
      {/* ホストの王冠アイコン */}
      {!isCompanion && isHost && (
        <Crown className="absolute -top-1 -left-1 h-4 w-4 text-[hsl(var(--state-warning))] bg-card-highlight rounded-full p-0.5 border-2 border-[hsl(var(--ui-white))]" />
      )}
      {/* 仲間の場合は数字を中央に半透明で表示 */}
      {isCompanion && companionIndex && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
          <span className="text-white text-sm font-bold">
            {companionIndex}
          </span>
        </div>
      )}
    </div>
  );
}

