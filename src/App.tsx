import React from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/jee/ErrorBoundary';
import { AppShell } from './components/jee/AppShell';
import { ConfirmDialog, ToastContainer } from './components/jee/ConfirmDialog';
import { YouTubePlayerView } from './components/jee/YouTubePlayerView';
import { PdfReaderModal } from './components/jee/PdfReaderModal';
import { AddLectureWizard } from './components/jee/AddLectureWizard';
import { DashboardView } from './views/jee/DashboardView';
import { SmartScheduleView } from './views/jee/SmartScheduleView';
import { LecturesView } from './views/jee/LecturesView';
import { PracticeSetsView } from './views/jee/PracticeSetsView';
import { PdfLibraryView } from './views/jee/PdfLibraryView';
import { JeeNotesView } from './views/jee/JeeNotesView';
import { BookmarksView } from './views/jee/BookmarksView';
import { RevisionView } from './views/jee/RevisionView';
import { AnalyticsView } from './views/jee/AnalyticsView';
import { SettingsView } from './views/jee/SettingsView';

const WorkspaceRouter: React.FC = () => {
  const {
    activeSection,
    activeLectureId,
    activePdfId,
    addLectureWizardOpen,
    addLectureDefaultSubject,
    closeAddLectureWizard,
    authReady,
    loadingData,
  } = useApp();

  if (!authReady || loadingData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <Loader2 size={28} className="animate-spin text-blue-500" />
        <p className="text-sm font-medium text-[var(--text-muted)]">Loading StudySync Duo...</p>
      </div>
    );
  }

  const renderView = () => {
    if (activeLectureId) return <YouTubePlayerView />;
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'schedule':
        return <SmartScheduleView />;
      case 'lectures':
        return <LecturesView />;
      case 'practice':
        return <PracticeSetsView />;
      case 'pdfs':
        return <PdfLibraryView />;
      case 'notes':
        return <JeeNotesView />;
      case 'bookmarks':
        return <BookmarksView />;
      case 'revision':
        return <RevisionView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <AppShell>
      {renderView()}
      {addLectureWizardOpen && (
        <AddLectureWizard
          defaultSubjectId={addLectureDefaultSubject}
          onClose={closeAddLectureWizard}
        />
      )}
      {activePdfId && <PdfReaderModal />}
      <ConfirmDialog />
      <ToastContainer />
    </AppShell>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WorkspaceRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
