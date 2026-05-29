'use client';
import React, { useEffect } from 'react';

interface ModalProps {
  visible: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  position?: 'center' | 'bottom';
}

export default function Modal({ visible, onClose, children, position = 'bottom' }: ModalProps) {
  useEffect(() => {
    if (visible) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/60"
      style={{ alignItems: position === 'center' ? 'center' : 'flex-end', justifyContent: 'center' }}
      onClick={e => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        className={`bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto
          ${position === 'bottom' ? 'rounded-t-2xl' : 'rounded-2xl mx-4'} p-6`}
        onClick={e => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
