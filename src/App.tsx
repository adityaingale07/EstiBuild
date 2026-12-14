import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/ToastProvider';
import { DashboardPage } from './pages/DashboardPage';
import { EstimationPage } from './pages/EstimationPage';
import { LabourRatesPage } from './pages/LabourRatesPage';
import { MaterialsPage } from './pages/MaterialsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SavedEstimatesPage } from './pages/SavedEstimatesPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppProvider>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/estimator" element={<EstimationPage />} />
                <Route path="/materials" element={<MaterialsPage />} />
                <Route path="/labour" element={<LabourRatesPage />} />
                <Route path="/projects" element={<SavedEstimatesPage />} />
                <Route path="/estimates" element={<Navigate to="/projects" replace />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </AppProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
