
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App'; // Changed import path
import './types'; // Ensure global types are included, especially for Window.OpenCC

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);