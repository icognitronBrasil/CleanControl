const fs = require('fs');

let content = fs.readFileSync('./src/components/layout/AppLayout.tsx', 'utf8');

// Replace App with AppLayout
content = content.replace(/export default function App\(\) \{/, 'export default function AppLayout({ children }: { children: React.ReactNode }) {');

// Replace Routes with {children}
content = content.replace(/<Routes>[\s\S]*?<\/Routes>/, '{children}');

// Fix imports (./ to ../../)
content = content.replace(/from '\.\//g, "from '../../");

// Write back
fs.writeFileSync('./src/components/layout/AppLayout.tsx', content);
console.log("AppLayout.tsx refactored successfully!");
