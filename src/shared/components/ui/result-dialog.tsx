import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface ResultDialogProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
  onAction?: () => void;
  actionText?: string;
}

const ResultDialog: React.FC<ResultDialogProps> = ({
  isOpen,
  onClose,
  type,
  title,
  message,
  onAction,
  actionText
}) => {
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-12 h-12 text-emerald-500" />;
      case 'error':
        return <XCircle className="w-12 h-12 text-rose-500" />;
      case 'info':
        return <AlertCircle className="w-12 h-12 text-blue-500" />;
      default:
        return <AlertCircle className="w-12 h-12 text-gray-500" />;
    }
  };

  const getIconBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-emerald-50';
      case 'error':
        return 'bg-rose-50';
      case 'info':
        return 'bg-blue-50';
      default:
        return 'bg-gray-50';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">{title}</DialogTitle>
        </DialogHeader>
        
        <div className="text-center space-y-4 py-4">
          <div className={`mx-auto w-20 h-20 rounded-full ${getIconBgColor()} flex items-center justify-center`}>
            {getIcon()}
          </div>
          
          <DialogDescription className="text-base text-foreground">
            {message}
          </DialogDescription>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-end">
          {onAction && actionText && (
            <Button 
              onClick={onAction}
              className="w-full sm:w-auto"
              variant={type === 'success' ? 'default' : 'outline'}
            >
              {actionText}
            </Button>
          )}
          <Button 
            onClick={onClose}
            variant="outline" 
            className="w-full sm:w-auto"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ResultDialog; 