import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

interface SiteContextType {
  selectedSiteId: string | null;
  setSelectedSiteId: (siteId: string | null) => void;
  isAllSites: boolean;
}

const SiteContext = createContext<SiteContextType | undefined>(undefined);

export function SiteProvider({ children }: { children: ReactNode }) {
  const { user, isOwner } = useAuth();
  const [selectedSiteId, setSelectedSiteIdState] = useState<string | null>(() => {
    const stored = localStorage.getItem("selectedSiteId");
    return stored || null;
  });

  useEffect(() => {
    if (selectedSiteId) {
      localStorage.setItem("selectedSiteId", selectedSiteId);
    } else {
      localStorage.removeItem("selectedSiteId");
    }
  }, [selectedSiteId]);

  useEffect(() => {
    if (user && !isOwner && !selectedSiteId) {
      const stored = localStorage.getItem("selectedSiteId");
      if (stored) {
        setSelectedSiteIdState(stored);
      }
    }
  }, [user, isOwner, selectedSiteId]);

  const setSelectedSiteId = (siteId: string | null) => {
    setSelectedSiteIdState(siteId);
  };

  const isAllSites = selectedSiteId === null && isOwner;

  return (
    <SiteContext.Provider value={{ selectedSiteId, setSelectedSiteId, isAllSites }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const context = useContext(SiteContext);
  if (context === undefined) {
    throw new Error("useSite must be used within a SiteProvider");
  }
  return context;
}
