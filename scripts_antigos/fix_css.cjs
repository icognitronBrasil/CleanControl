const fs = require('fs');

const original = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap');
@import "tailwindcss";

@theme {
 --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
 --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
 --breakpoint-xs: 480px;
 
 --color-brand: #1e3a8a; /* Blue 900 */
 --color-brand-light: #3b82f6; /* Blue 500 */
}

@layer utilities {
 .bg-glass {
 background: rgba(15, 23, 42, 0.7);
 backdrop-filter: blur(12px);
 -webkit-backdrop-filter: blur(12px);
 }
 
 .border-glass {
 border: 1px solid rgba(255, 255, 255, 0.05);
 }

 .glass-panel {
 background: rgba(15, 23, 42, 0.4);
 backdrop-filter: blur(12px);
 -webkit-backdrop-filter: blur(12px);
 border: 1px solid rgba(255, 255, 255, 0.05);
 box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
 }

 .glass-panel-hover {
 transition: all 0.2s ease;
 }
 .glass-panel-hover:hover {
 border-color: rgba(255, 255, 255, 0.1);
 background: rgba(15, 23, 42, 0.6);
 box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -4px rgba(0, 0, 0, 0.2);
 transform: translateY(-1px);
 }

 .neon-text-blue {
 color: #38bdf8;
 }

 .neon-text-pink {
 color: #f472b6;
 }

 .glass-button {
 background: rgba(15, 23, 42, 0.4);
 border: 1px solid rgba(255, 255, 255, 0.1);
 transition: all 0.2s ease;
 }
 
 .glass-button:hover {
 border-color: rgba(255, 255, 255, 0.2);
 background: rgba(255, 255, 255, 0.05);
 }

 @keyframes blink-red {
 0%, 100% { 
 background-color: var(--color-red-50); 
 color: var(--color-red-700); 
 border-color: var(--color-red-100); 
 }
 50% { 
 background-color: var(--color-red-600); 
 color: white; 
 border-color: var(--color-red-700); 
 }
 }
 .animate-blink-red {
 animation: blink-red 1s cubic-bezier(0.4, 0, 0.6, 1) infinite;
 }
 
 @keyframes blink-service {
 0%, 50%, 100% {
 border-color: #1e3a8a;
 box-shadow: 0 0 0 2px rgba(30, 58, 138, 0.1);
 background-color: rgba(191, 219, 254, 0.1);
 }
 }
 .animate-blink-service {
 animation: blink-service 0.7s ease-in-out infinite;
 }

 @keyframes blink-orcamento {
 0%, 100% {
 border-color: #d97706; /* Amber-600 */
 box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.2);
 background-color: rgba(254, 243, 199, 0.1);
 }
 50% {
 border-color: rgba(245, 158, 11, 0.1);
 box-shadow: 0 0 0 0px rgba(245, 158, 11, 0);
 background-color: transparent;
 }
 }
 .animate-blink-orcamento {
 animation: blink-orcamento 1.5s ease-in-out infinite;
 }
}

* {
 font-style: normal !important;
}

.italic, [class*="italic"] {
 font-style: normal !important;
}

body {
 background-color: #090e17;
 background-image: 
 radial-gradient(circle at top right, rgba(15, 23, 42, 0.5) 0%, transparent 60%);
 background-attachment: fixed;
 color: #e2e8f0;
 transition: background-color 0.3s ease, color 0.3s ease;
}

@media (min-width: 1024px) {
 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > aside:nth-of-type(1) > nav:nth-of-type(1) {
 position: static !important;
 overflow: visible !important;
 overflow-y: visible !important;
 max-height: none !important;
 height: auto !important;
 }

 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > main:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) {
 overflow: visible !important;
 overflow-y: visible !important;
 max-height: none !important;
 height: auto !important;
 }

 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > main:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) .overflow-y-auto,
 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > main:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) [class*="overflow-y-"],
 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > main:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) .max-h-60,
 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > main:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) .max-h-\\[50vh\\],
 div#root:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > main:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) .max-h-\\[70vh\\] {
 overflow-y: visible !important;
 max-height: none !important;
 height: auto !important;
 }
}

.glass-input {
  background-color: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #ffffff;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: all 0.2s ease;
}
.glass-input:focus {
  border-color: rgba(59, 130, 246, 0.5);
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
  outline: none;
}
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.2);
}
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
`;

fs.writeFileSync('src/index.css', original);
console.log('Fixed index.css');
