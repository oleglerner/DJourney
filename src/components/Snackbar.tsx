import React, { useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';

interface SnackbarProps {
  message: string;
  type?: 'error' | 'success' | 'info';
  onClose: () => void;
  autoHideDuration?: number;
}

export function Snackbar({ 
  message, 
  type = 'error',
  onClose,
  autoHideDuration = 5000 
}: SnackbarProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, autoHideDuration);

    return () => clearTimeout(timer);
  }, [autoHideDuration, onClose]);

  const bgColor = {
    error: 'bg-red-50',
    success: 'bg-green-50',
    info: 'bg-blue-50'
  }[type];

  const textColor = {
    error: 'text-red-800',
    success: 'text-green-800',
    info: 'text-blue-800'
  }[type];

  const iconColor = {
    error: 'text-red-400',
    success: 'text-green-400',
    info: 'text-blue-400'
  }[type];

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex items-center ${bgColor} p-4 rounded-lg shadow-lg max-w-md animate-slide-up`}>
      <div className="flex-shrink-0">
        <AlertCircle className={`h-5 w-5 ${iconColor}`} />
      </div>
      <div className={`ml-3 ${textColor}`}>
        <p className="text-sm font-medium">{message}</p>
      </div>
      <button
        onClick={onClose}
        className={`ml-4 flex-shrink-0 rounded-md p-1.5 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-offset-2 ${textColor}`}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}