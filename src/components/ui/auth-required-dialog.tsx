'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

interface AuthRequiredDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  action?: 'create' | 'join';
}

export function AuthRequiredDialog({ 
  isOpen, 
  onClose, 
  title = 'アカウントが必要です',
  description,
  action = 'create'
}: AuthRequiredDialogProps) {
  const router = useRouter();

  const defaultDescription = action === 'create' 
    ? 'パーティを投稿するには、アカウントにログインする必要があります。'
    : 'パーティに参加するには、アカウントにログインする必要があります。';

  const handleLoginClick = () => {
    onClose();
    router.push('/auth/login');
  };

  const handleSignupClick = () => {
    onClose();
    router.push('/auth/register');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-6">
        <DialogTitle className="text-lg font-semibold text-center">
          {title}
        </DialogTitle>
        <DialogDescription className="text-center text-muted-foreground mb-6">
          {description || defaultDescription}
        </DialogDescription>
        <div className="flex flex-col gap-3">
          <Button 
            onClick={handleLoginClick}
            className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
          >
            ログイン
          </Button>
          <Button 
            onClick={handleSignupClick}
            variant="outline"
            className="w-full"
          >
            新規登録
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
