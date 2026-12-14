import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

interface AnnouncerContextValue {
  announcePolite: (message: string) => void;
  announceAssertive: (message: string) => void;
  lastPoliteMessage: string;
  lastAssertiveMessage: string;
}

const AnnouncerContext = createContext<AnnouncerContextValue>({
  announcePolite: () => undefined,
  announceAssertive: () => undefined,
  lastPoliteMessage: '',
  lastAssertiveMessage: '',
});

export const LiveAnnouncerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');
  const politeTimerRef = useRef<number | null>(null);
  const assertiveTimerRef = useRef<number | null>(null);

  const announcePolite = useCallback((message: string) => {
    setPoliteMessage('');
    if (politeTimerRef.current) {
      window.clearTimeout(politeTimerRef.current);
    }
    politeTimerRef.current = window.setTimeout(() => {
      setPoliteMessage(message);
    }, 30);
  }, []);

  const announceAssertive = useCallback((message: string) => {
    setAssertiveMessage('');
    if (assertiveTimerRef.current) {
      window.clearTimeout(assertiveTimerRef.current);
    }
    assertiveTimerRef.current = window.setTimeout(() => {
      setAssertiveMessage(message);
    }, 30);
  }, []);

  return (
    <AnnouncerContext.Provider
      value={{
        announcePolite,
        announceAssertive,
        lastPoliteMessage: politeMessage,
        lastAssertiveMessage: assertiveMessage,
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeMessage}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveMessage}
      </div>
    </AnnouncerContext.Provider>
  );
};

export function useLiveAnnouncer(): AnnouncerContextValue {
  return useContext(AnnouncerContext);
}
