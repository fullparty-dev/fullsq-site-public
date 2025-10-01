'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

interface PartyLimitDialogProps {
  isOpen: boolean;
  onClose: () => void;
  action?: 'create' | 'join';
}

export function PartyLimitDialog({ 
  isOpen, 
  onClose, 
  action = 'create'
}: PartyLimitDialogProps) {
  const router = useRouter();

  const title = action === 'create' ? 'パーティ作成制限' : 'パーティ参加制限';
  const description = action === 'create' 
    ? '既に他のパーティに参加しているため、新しいパーティを作成できません。'
    : '既に他のパーティに参加しているため、新しいパーティに参加できません。';

  const handleGoToParty = () => {
    router.push('/home/participating');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-6">
        <DialogTitle className="text-lg font-semibold text-center">
          {title}
        </DialogTitle>
        <DialogDescription className="text-center text-muted-foreground mb-6">
          {description}
        </DialogDescription>
        <div className="flex flex-col gap-3">
          <Button 
            onClick={handleGoToParty}
            className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
          >
            現在のパーティを確認
          </Button>
          <Button 
            onClick={onClose}
            variant="outline"
            className="w-full"
          >
            キャンセル
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
