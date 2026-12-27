import React from 'react';
import { TaiChiProvider, useTaiChi } from './context/TaiChiContext';
import { NavigationShell } from './components/NavigationShell';
import { DashboardScreen, WelcomeScreen } from './components/WelcomeDashboard';
import { LibraryScreen, MovementLessonScreen } from './components/LibraryAndLesson';
import { PracticeStudio3DScreen } from './components/PracticeStudio3D';
import { GuidedPracticeScreen } from './components/GuidedPracticePlayer';
import { AudioSettingsScreen } from './components/AudioSettingsView';
import { AchievementsScreen, AnalyticsScreen, ChallengesScreen } from './components/GamificationViews';
import { AdminCmsScreen, CoachScreen, PostureCameraScreen, ProfileScreen } from './components/CoachPostureAndAdmin';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F4EC] p-6 text-[#17231E]">
          <div className="max-w-md rounded-2xl border border-[#1B4332]/15 bg-white p-6 shadow-lg">
            <h1 className="font-display text-2xl font-semibold text-[#1B4332]">Something Interrupted Practice</h1>
            <p className="mt-2 text-xs leading-relaxed opacity-80">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                window.location.reload();
              }}
              className="mt-4 rounded-xl bg-[#2D6A4F] px-4 py-2 text-xs font-semibold text-[#F7F4EC]"
            >
              Return to Sanctuary
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ScreenRouter: React.FC = () => {
  const { screen } = useTaiChi();

  switch (screen) {
    case 'welcome':
      return <WelcomeScreen />;
    case 'library':
      return <LibraryScreen />;
    case 'lesson':
      return <MovementLessonScreen />;
    case 'studio':
      return <PracticeStudio3DScreen />;
    case 'guided':
      return <GuidedPracticeScreen />;
    case 'audio':
      return <AudioSettingsScreen />;
    case 'challenges':
      return <ChallengesScreen />;
    case 'achievements':
      return <AchievementsScreen />;
    case 'analytics':
      return <AnalyticsScreen />;
    case 'coach':
      return <CoachScreen />;
    case 'posture':
      return <PostureCameraScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'admin':
      return <AdminCmsScreen />;
    case 'dashboard':
    default:
      return <DashboardScreen />;
  }
};

export const App: React.FC = () => {
  return (
    <AppErrorBoundary>
      <TaiChiProvider>
        <NavigationShell>
          <ScreenRouter />
        </NavigationShell>
      </TaiChiProvider>
    </AppErrorBoundary>
  );
};

export default App;
