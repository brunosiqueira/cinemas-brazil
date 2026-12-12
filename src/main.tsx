import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { i18nReady } from './i18n';
import './styles.css';

void i18nReady.then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
