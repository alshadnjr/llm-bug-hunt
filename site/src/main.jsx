import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/martian-mono/wght.css';
import './styles/base.css';
import './styles/site.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
