import { useAppStore } from './store';
import DemoPage from './pages/DemoPage';
import SearchPage from './pages/SearchPage';

export default function App() {
  const { currentPage } = useAppStore();
  
  return (
    <div>
      {currentPage === 'demo' && <DemoPage />}
      {currentPage === 'search' && <SearchPage />}
    </div>
  );
}
