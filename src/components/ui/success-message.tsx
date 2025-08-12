import { CheckCircle, X } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

interface SuccessMessageProps {
  message: string | null;
  onDismiss?: () => void;
  className?: string;
}

export function SuccessMessage({ 
  message, 
  onDismiss, 
  className 
}: SuccessMessageProps) {
  if (!message) return null;

  return (
    <div className={cn(
      'rounded-md border border-green-200 bg-green-50 p-4 flex items-start gap-3 text-green-800',
      className
    )}>
      <CheckCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1 text-sm">
        {message}
      </div>
      {onDismiss && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="flex-shrink-0 h-6 w-6 p-0 hover:bg-transparent"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">閉じる</span>
        </Button>
      )}
    </div>
  );
}
