import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AssistantTransactionContext } from '../api/assistantApi';

interface AssistantPageContextValue {
  transaction?: AssistantTransactionContext;
  setTransaction: (transaction?: AssistantTransactionContext) => void;
}

const AssistantPageContext = createContext<AssistantPageContextValue | undefined>(undefined);

export const AssistantPageContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transaction, setTransaction] = useState<AssistantTransactionContext>();
  const location = useLocation();

  useEffect(() => {
    if (!/^\/transactions\/\d+\/?$/.test(location.pathname)) setTransaction(undefined);
  }, [location.pathname]);

  const value = useMemo(() => ({ transaction, setTransaction }), [transaction]);
  return <AssistantPageContext.Provider value={value}>{children}</AssistantPageContext.Provider>;
};

export const useAssistantPageContext = () => {
  const context = useContext(AssistantPageContext);
  if (!context) throw new Error('useAssistantPageContext must be used inside its provider');
  return context;
};
