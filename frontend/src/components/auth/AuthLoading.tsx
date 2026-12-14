import React from 'react';
import { VeyraLoader } from '../common/VeyraLoader';

interface AuthLoadingProps {
  message?: string;
}

export const AuthLoading: React.FC<AuthLoadingProps> = ({
  message = 'Verifying your session...',
}) => {
  return (
    <VeyraLoader
      fullScreen
      message={message}
      submessage="Restoring your VEYRA workspace securely"
    />
  );
};
