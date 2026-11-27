import { useState, useEffect } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import { PortfolioDataProvider, usePortfolioData } from "./context/PortfolioDataContext";
import { isLocalhost } from "./config/firebase";
import LoadingScreen from "./components/LoadingScreen";
import CustomCursor from "./components/CustomCursor";
import ArcadeGameModal from "./components/ArcadeGameModal";
import AdminModal from "./components/Admin/AdminModal";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import Stats from "./sections/Stats";
import Skills from "./sections/Skills";
import Experience from "./sections/Experience";
import Projects from "./sections/Projects";
import Contact from "./sections/Contact";
import Footer from "./sections/Footer";
import ProjectDetailView from "./components/ProjectDetailView";

const checkIsAdminRoute = () => {
  if (typeof window === "undefined" || !isLocalhost()) return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === "/admin" ||
    path === "/admin/" ||
    path === "/dashboard" ||
    path === "/dashboard/" ||
    hash === "#admin" ||
    hash === "#dashboard"
  );
};

// --- Main App Content ---
function PortfolioAppContent() {
  const { projects } = usePortfolioData();
  const isLocal = isLocalhost();
  const [gameStarted, setGameStarted] = useState(() => checkIsAdminRoute());
  const [selectedProject, setSelectedProject] = useState(null);
  const [showArcade, setShowArcade] = useState(false);
  const [showAdmin, setShowAdmin] = useState(() => checkIsAdminRoute());

  // Check URL path or hash for #admin, /admin, #dashboard (localhost only), or #project-<id>
  useEffect(() => {
    const handleRoute = () => {
      const hash = window.location.hash;

      if (checkIsAdminRoute()) {
        setGameStarted(true);
        setShowAdmin(true);
        return;
      }

      if (hash.startsWith("#project-")) {
        const projId = hash.replace("#project-", "");
        const found = projects.find((p) => String(p.id) === String(projId));
        if (found) {
          setSelectedProject(found);
          return;
        }
      }

      // If hash cleared or not a project hash
      if (!hash.startsWith("#project-")) {
        setSelectedProject(null);
      }
    };

    handleRoute();
    window.addEventListener("hashchange", handleRoute);
    window.addEventListener("popstate", handleRoute);
    return () => {
      window.removeEventListener("hashchange", handleRoute);
      window.removeEventListener("popstate", handleRoute);
    };
  }, [projects]);

  // Keep selectedProject in sync when projects change in real-time or CMS
  useEffect(() => {
    if (selectedProject) {
      const found = projects.find((p) => String(p.id) === String(selectedProject.id));
      if (found && found !== selectedProject) {
        setSelectedProject(found);
      }
    }
  }, [projects, selectedProject]);

  // Keyboard shortcut: Ctrl+Shift+A (or Cmd+Shift+A) to open Admin CMS (localhost only)
  useEffect(() => {
    if (!isLocal) return;
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "A" || e.key === "a")) {
        e.preventDefault();
        setGameStarted(true);
        setShowAdmin((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLocal]);

  const handleSelectProject = (project) => {
    window.location.hash = `project-${project.id}`;
    setSelectedProject(project);
  };

  const handleBackToMain = () => {
    if (window.location.hash.startsWith("#project-")) {
      window.history.back();
    } else {
      setSelectedProject(null);
    }
    setTimeout(() => {
      document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleOpenAdmin = () => {
    if (!isLocal) return;
    setGameStarted(true);
    setShowAdmin(true);
    if (!window.location.hash.includes("admin")) {
      window.location.hash = "admin";
    }
  };

  const handleCloseAdmin = () => {
    setShowAdmin(false);
    if (window.location.hash === "#admin" || window.location.hash === "#dashboard") {
      window.history.replaceState(null, "", window.location.pathname);
    }
    const path = window.location.pathname.toLowerCase();
    if (path.startsWith("/admin") || path.startsWith("/dashboard")) {
      window.history.replaceState(null, "", "/");
    }
  };

  if (!gameStarted && (!showAdmin || !isLocal)) {
    return (
      <ThemeProvider>
        <CustomCursor />
        <LoadingScreen onComplete={() => setGameStarted(true)} />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <CustomCursor />

      {/* Localhost-only Admin CMS Modal */}
      {isLocal && <AdminModal isOpen={showAdmin} onClose={handleCloseAdmin} />}

      {showArcade && (
        <ArcadeGameModal onClose={() => setShowArcade(false)} />
      )}

      {selectedProject ? (
        <ProjectDetailView
          project={selectedProject}
          onSelectProject={handleSelectProject}
          onBack={handleBackToMain}
        />
      ) : (
        <>
          <Navbar onOpenArcade={() => setShowArcade(true)} />
          <Hero onOpenArcade={() => setShowArcade(true)} />
          <Stats />
          <Projects onSelectProject={handleSelectProject} />
          <Skills />
          <Experience />
          <Contact />
          <Footer onOpenAdmin={isLocal ? handleOpenAdmin : undefined} />
        </>
      )}
    </ThemeProvider>
  );
}

// --- App Root Provider ---
export default function App() {
  return (
    <PortfolioDataProvider>
      <PortfolioAppContent />
    </PortfolioDataProvider>
  );
}
