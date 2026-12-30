const fs = require('fs');
const path = require('path');

const agendaPath = path.join(__dirname, 'src', 'pages', 'Agenda.tsx');
let content = fs.readFileSync(agendaPath, 'utf8');

// Add import for PhotoGalleryModal
const modalImport = `import { PhotoGalleryModal } from '../components/PhotoGalleryModal';\n`;
if (!content.includes('PhotoGalleryModal')) {
    content = content.replace("import WhatsAppModal from '../components/WhatsAppModal';", modalImport + "import WhatsAppModal from '../components/WhatsAppModal';");
}

// Add state for photo gallery
const stateRegex = /const \[selectedServiceForRework, setSelectedServiceForRework\] = useState<any \| null>\(null\);/;
if (!content.includes('isPhotoGalleryOpen')) {
    content = content.replace(stateRegex, "const [selectedServiceForRework, setSelectedServiceForRework] = useState<any | null>(null);\n  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);\n  const [photoGalleryService, setPhotoGalleryService] = useState<any | null>(null);");
}

// Pass onPhotos to ServiceCard
if (!content.includes('onPhotos={handleOpenPhotos}')) {
    const handlePhotosStr = `  const handleOpenPhotos = (service: any) => {
    setPhotoGalleryService(service);
    setIsPhotoGalleryOpen(true);
  };\n\n`;
    content = content.replace("const handleCancelService = async () => {", handlePhotosStr + "  const handleCancelService = async () => {");
    
    // There are multiple ServiceCard usages in Agenda.tsx (maybe). Let's replace globally if possible, but safer to use regex.
    content = content.replace(/<ServiceCard([\s\S]*?)onFinish=\{handleFinishClick\}/g, `<ServiceCard$1onFinish={handleFinishClick}\n                        onPhotos={handleOpenPhotos}`);
}

// Render PhotoGalleryModal at the end of the file, before the last `</div>`
if (!content.includes('<PhotoGalleryModal')) {
    const modalJSX = `
      <PhotoGalleryModal 
        isOpen={isPhotoGalleryOpen}
        onClose={() => setIsPhotoGalleryOpen(false)}
        service={photoGalleryService}
        onUpdate={refresh}
      />
    </div>
  );
}`;
    // Replace the very end of the file
    content = content.replace(/<\/div>\s*\);\s*\}\s*$/, modalJSX);
}

fs.writeFileSync(agendaPath, content, 'utf8');
console.log('Agenda updated successfully');
