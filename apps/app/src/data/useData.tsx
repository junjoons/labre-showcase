import { createContext, useContext, type ReactNode } from 'react';
import type { DataProvider } from './types';

const DataContext = createContext<DataProvider | null>(null);

export function DataProviderRoot({
  provider,
  children,
}: {
  provider: DataProvider;
  children: ReactNode;
}) {
  return <DataContext.Provider value={provider}>{children}</DataContext.Provider>;
}

export function useData(): DataProvider {
  const provider = useContext(DataContext);
  if (!provider) throw new Error('useData는 DataProviderRoot 안에서만 쓴다');
  return provider;
}
