import React, { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { PomodoroProvider } from './context/PomodoroContext';
import { ErrorBoundary } from './components/jee/ErrorBoundary';
import { AppShell } from './components/jee/AppShell';
import { ConfirmDialog, ToastContainer } from './components/jee/ConfirmDialog';
import { AddLectureWizard } from './components/jee/AddLectureWizard';
import { DashboardView } from './views/jee/DashboardView';
import { SmartScheduleView } from './views/jee/SmartScheduleView';
import { LecturesView } from './views/jee/LecturesView';
import { PracticeSetsView } from './views/jee/PracticeSetsView';
import { PdfLibraryView } from './views/jee/PdfLibraryView';
import { JeeNotesView } from './views/jee/JeeNotesView';
import { BookmarksView } from './views/jee/BookmarksView';
import { RevisionView } from './views/jee/RevisionView';
import { SettingsView } from './views/jee/SettingsView';

const YouTubePlayerView = lazy(() =>
  import('./components/jee/YouTubePlayerView').then((m) => ({ default: m.YouTubePlayerView }))
);
const PdfReaderModal = lazy(() =>
  import('./components/jee/PdfReaderModal').then((m) => ({ default: m.PdfReaderModal }))
);
const AnalyticsView = lazy(() =>
  import('./views/jee/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const FormulasView = lazy(() =>
  import('./views/jee/FormulasView').then((m) => ({ default: m.FormulasView }))
);
const FoundationBridgeView = lazy(() =>
  import('./views/jee/FoundationBridgeView').then((m) => ({ default: m.FoundationBridgeView }))
);
const ReferenceHubView = lazy(() =>
  import('./views/jee/ReferenceHubView').then((m) => ({ default: m.ReferenceHubView }))
);
const WeightageView = lazy(() =>
  import('./views/jee/WeightageView').then((m) => ({ default: m.WeightageView }))
);
const SyllabusView = lazy(() =>
  import('./views/jee/SyllabusView').then((m) => ({ default: m.SyllabusView }))
);
const MistakeLogView = lazy(() =>
  import('./views/jee/MistakeLogView').then((m) => ({ default: m.MistakeLogView }))
);
const AiTutorView = lazy(() =>
  import('./views/jee/AiTutorView').then((m) => ({ default: m.AiTutorView }))
);

const LazyFallback: React.FC = () => (
  <div className="flex items-center justify-center py-20 text-[var(--text-muted)]">
    <Loader2 size={22} className="animate-spin text-[var(--accent-primary)]" />
  </div>
);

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
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <img
          src="./apple-touch-icon.png"
          alt="Rehan Study Point"
          className="w-12 h-12 rounded-2xl border border-[var(--border-hairline)] shadow-sm"
        />
        <div className="text-center space-y-1">
          <p className="font-display text-base font-bold tracking-tight">Rehan Study Point</p>
          <p className="text-xs text-[var(--text-muted)] inline-flex items-center gap-2">
            <Loader2 size={13} className="animate-spin text-[var(--accent-primary)]" />
            Preparing your workspace...
          </p>
        </div>
      </div>
    );
  }

  const renderView = () => {
    if (activeLectureId) {
      return (
        <Suspense fallback={<LazyFallback />}>
          <YouTubePlayerView />
        </Suspense>
      );
    }
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'ai_tutor':
        return (
          <Suspense fallback={<LazyFallback />}>
            <AiTutorView />
          </Suspense>
        );
      case 'schedule':
        return <SmartScheduleView />;
      case 'lectures':
        return <LecturesView />;
      case 'practice':
        return <PracticeSetsView />;
      case 'pdfs':
        return <PdfLibraryView />;
      case 'foundation':
        return (
          <Suspense fallback={<LazyFallback />}>
            <FoundationBridgeView />
          </Suspense>
        );
      case 'formulas':
        return (
          <Suspense fallback={<LazyFallback />}>
            <FormulasView />
          </Suspense>
        );
      case 'reference':
        return (
          <Suspense fallback={<LazyFallback />}>
            <ReferenceHubView />
          </Suspense>
        );
      case 'weightage':
        return (
          <Suspense fallback={<LazyFallback />}>
            <WeightageView />
          </Suspense>
        );
      case 'syllabus':
        return (
          <Suspense fallback={<LazyFallback />}>
            <SyllabusView />
          </Suspense>
        );
      case 'mistakes':
        return (
          <Suspense fallback={<LazyFallback />}>
            <MistakeLogView />
          </Suspense>
        );
      case 'notes':
        return <JeeNotesView />;
      case 'bookmarks':
        return <BookmarksView />;
      case 'revision':
        return <RevisionView />;
      case 'analytics':
        return (
          <Suspense fallback={<LazyFallback />}>
            <AnalyticsView />
          </Suspense>
        );
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      <AppShell>{renderView()}</AppShell>
      {addLectureWizardOpen && (
        <AddLectureWizard
          defaultSubjectId={addLectureDefaultSubject}
          onClose={closeAddLectureWizard}
        />
      )}
      {activePdfId && (
        <Suspense fallback={<LazyFallback />}>
          <PdfReaderModal />
        </Suspense>
      )}
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <PomodoroProvider>
          <WorkspaceRouter />
        </PomodoroProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
