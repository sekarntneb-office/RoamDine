import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider, GeoProvider } from './context.jsx';
import './styles.css';
createRoot(document.getElementById('root')).render(
  <BrowserRouter><AuthProvider><GeoProvider><App /></GeoProvider></AuthProvider></BrowserRouter>
);
