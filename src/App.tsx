import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LibraryPage } from './pages/LibraryPage';
import { DesignPage } from './pages/DesignPage';
import { ReaderPage } from './pages/ReaderPage';
import { Toaster } from './components/ui/Toaster';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LibraryPage />} />
        <Route path="/read/:docId" element={<ReaderPage />} />
        <Route path="/design" element={<DesignPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}
