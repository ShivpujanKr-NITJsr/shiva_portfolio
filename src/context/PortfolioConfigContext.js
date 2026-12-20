import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Resume as BundledResume } from "../components/assets";
import { DEFAULT_PROJECTS } from "../data/defaultProjects";

export const DEFAULT_LINKEDIN_URL =
  "https://www.linkedin.com/in/shiv-p-kumar-008003198/";

const PortfolioConfigContext = createContext({
  linkedinUrl: DEFAULT_LINKEDIN_URL,
  resumeUrl: BundledResume,
  resumeFilename: "Shivpujan_Kumar_Resume.pdf",
  projects: DEFAULT_PROJECTS,
  loading: false,
  refreshConfig: async () => {},
});

export const PortfolioConfigProvider = ({ children }) => {
  const [config, setConfig] = useState({
    linkedinUrl: DEFAULT_LINKEDIN_URL,
    resumeUrl: BundledResume,
    resumeFilename: "Shivpujan_Kumar_Resume.pdf",
    projects: DEFAULT_PROJECTS,
  });
  const [loading, setLoading] = useState(true);

  const refreshConfig = useCallback(async () => {
    try {
      const response = await fetch(`/api/config?_t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      setConfig({
        linkedinUrl: data.linkedinUrl || DEFAULT_LINKEDIN_URL,
        resumeUrl: data.activeResume?.id
          ? `/api/resume?v=${encodeURIComponent(data.activeResume.id)}`
          : BundledResume,
        resumeFilename: data.activeResume?.filename || "Shivpujan_Kumar_Resume.pdf",
        projects: Array.isArray(data.projects) ? data.projects : DEFAULT_PROJECTS,
      });
    } catch (_err) {
      // Fall back to default bundled assets when API is unreachable (e.g. plain CRA dev server).
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  return (
    <PortfolioConfigContext.Provider
      value={{
        ...config,
        loading,
        refreshConfig,
      }}
    >
      {children}
    </PortfolioConfigContext.Provider>
  );
};

export const usePortfolioConfig = () => useContext(PortfolioConfigContext);
