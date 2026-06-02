import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import Home from './components/Home.jsx';
import JwtLab from './components/JwtLab.jsx';
import { initSmoothScroll } from './lib/scroll.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

initSmoothScroll();

if (document.fonts) {
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/home" element={<Home />} />
        <Route path="/jwt-token" element={<JwtLab />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
