import { createContext, useContext, useState } from 'react';
import type { Skill } from '../types/skill';

interface CompareContextValue {
  items: Skill[];
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  toggleCompare: (skill: Skill) => void;
  isComparing: (id: string) => boolean;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Skill[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const toggleCompare = (skill: Skill) => {
    setItems((prev) => {
      if (prev.some((s) => s.id === skill.id)) {
        return prev.filter((s) => s.id !== skill.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), skill];
      }
      return [...prev, skill];
    });
  };

  const isComparing = (id: string) => items.some((s) => s.id === id);
  const clearCompare = () => {
    setItems([]);
    setModalOpen(false);
  };

  return (
    <CompareContext.Provider
      value={{ items, modalOpen, setModalOpen, toggleCompare, isComparing, clearCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
