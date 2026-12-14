import React from 'react';
import { Modal } from './Modal';

export interface PhotoLightboxModalProps {
  open: boolean;
  photoUrl: string | null;
  title?: string;
  caption?: string;
  onClose: () => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  open,
  photoUrl,
  title = 'Foto Bukti WFH',
  caption,
  onClose,
}) => {
  if (!photoUrl) return null;

  return (
    <Modal open={open} title={title} subtitle={caption} onClose={onClose} size="lg">
      <div className="flex flex-col items-center">
        <img
          src={photoUrl}
          alt={title}
          className="max-h-[68vh] w-full rounded-lg border border-slate-200 bg-slate-100 object-contain"
        />
      </div>
    </Modal>
  );
};
