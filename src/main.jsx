import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/fraunces/wght-italic.css';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import { setupAppUpdates, watchForAppUpdates } from './utils/appUpdates';

setupAppUpdates();
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    watchForAppUpdates(registration);
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
