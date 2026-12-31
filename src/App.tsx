import { AppProvider, useApp } from './hooks/useAppContext';
import { AuthProvider } from './hooks/useAuth';
import { AppRouter } from './app/AppRouter';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { ToastViewport } from './components/ui/Toast';

function AppShell() {
  const { route } = useApp();
  const isStandaloneAdmin = route.name === 'admin';

  if (isStandaloneAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
        <AppRouter />
        <ToastViewport />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Header />
      <main className="flex-1">
        <AppRouter />
      </main>
      <Footer />
      <ToastViewport />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </AppProvider>
  );
}
