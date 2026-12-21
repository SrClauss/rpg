import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Konva from 'konva';
import App from './App';
import './index.css';

// Silence Konva layer advisory warnings (we intentionally isolate static biome/grid from active token layers)
Konva.showWarnings = false;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
