import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import type { SiteUser } from '../shared/types';
import { fetchCurrentUser, logout } from './services/api';
import { useAppStore } from './store';
import DemoPage from './pages/DemoPage';
import SearchPage from './pages/SearchPage';
import LoginPage from './pages/LoginPage';

export default function App() {
  const { currentPage } = useAppStore();
  const [user, setUser] = useState<SiteUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .finally(() => setCheckingAuth(false));
  }, []);

  if (checkingAuth) return <div className="min-h-screen bg-gray-50" />;
  if (!user) return <LoginPage onLogin={setUser} />;
  
  return (
    <div>
      <button
        onClick={async () => {
          await logout();
          setUser(null);
        }}
        className="fixed top-5 right-5 z-40 flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm text-gray-600 hover:text-[#165DFF]"
      >
        <LogOut className="w-4 h-4" />
        退出登录
      </button>
      {currentPage === 'demo' && <DemoPage />}
      {currentPage === 'search' && <SearchPage />}
    </div>
  );
}
