import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './assets/fonts/estedad-fd.css';
import 'vazirmatn/misc/Farsi-Digits/Vazirmatn-FD-font-face.css';
import './index.css';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
);
