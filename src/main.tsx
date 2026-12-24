import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { session } from './state/session';
import { updates } from './state/updates';
import './theme.css';
import './styles.css';

void session.start();
void updates.start();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
