const fs = require('fs');
const path = require('path');

const targetPath = path.join(__dirname, 'src', 'pages', 'Agenda.tsx');
let content = fs.readFileSync(targetPath, 'utf8');

// 1. Add AgendaProvider and useAgenda imports
if (!content.includes('useAgenda')) {
  content = content.replace(
    "import AgendaSelectionModal from '../components/AgendaSelectionModal';",
    "import { AgendaProvider, useAgenda } from '../contexts/AgendaContext';\nimport AgendaSelectionModal from '../components/AgendaSelectionModal';"
  );
}

// 2. Remove all those specific useState lines
const statesToRemove = [
  "const [highlightedServiceId, setHighlightedServiceId] = useState<number | null>(null);",
  "const [highlightedDate, setHighlightedDate] = useState<Date | null>(null);",
  "const [isFilaColetasOpen, setIsFilaColetasOpen] = useState(false);",
  "const [isLavanderiaOpen, setIsLavanderiaOpen] = useState(false);",
  "const [isNewOrcamentoOpen, setIsNewOrcamentoOpen] = useState(false);",
  "const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);",
  "const [isPastDateBlockedModalOpen, setIsPastDateBlockedModalOpen] = useState(false);",
  "const [isReportModalOpen, setIsReportModalOpen] = useState(false);",
  "const [isOpenReportModalOpen, setIsOpenReportModalOpen] = useState(false);",
  "const [copiedServiceId, setCopiedServiceId] = useState<number | null>(null);",
  "const [finishingServiceId, setFinishingServiceId] = useState<number | null>(null);",
  "const [idToEditClient, setIdToEditClient] = useState<number | null>(null);",
  "const [showFinishSuccess, setShowFinishSuccess] = useState(false);",
  "const [selectedSlot, setSelectedSlot] = useState<{ hour: number, date: Date } | null>(null);",
  "const [showAllHours, setShowAllHours] = useState(false);",
  "const [initialClientForNewOrcamento, setInitialClientForNewOrcamento] = useState<any>(null);",
  "const [serviceToChangeTeam, setServiceToChangeTeam] = useState<any | null>(null);",
  "const [servicesToChangeTeam, setServicesToChangeTeam] = useState<any[] | null>(null);",
  "const [tempSelectedTeamId, setTempSelectedTeamId] = useState<number | null>(null);",
  "const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);",
  "const [whatsAppModalService, setWhatsAppModalService] = useState<any | null>(null);",
  "const [whatsAppModalClient, setWhatsAppModalClient] = useState<any | null>(null);",
  "const [whatsAppModalTechnician, setWhatsAppModalTechnician] = useState<any | null>(null);",
  "const [serviceToEdit, setServiceToEdit] = useState<any | null>(null);",
  "const [serviceActionChoice, setServiceActionChoice] = useState<any | null>(null);",
  "const [cancelStep, setCancelStep] = useState<'decision' | 'reason' | 'confirmation'>('decision');",
  "const [cancelReason, setCancelReason] = useState(\"\");",
  "const [preSelectedDate, setPreSelectedDate] = useState<Date | null>(null);",
  "const [selectedServiceForRework, setSelectedServiceForRework] = useState<any | null>(null);",
  "const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);",
  "const [photoGalleryService, setPhotoGalleryService] = useState<any | null>(null);",
  "const [selectedServiceToFinish, setSelectedServiceToFinish] = useState<any | null>(null);",
  "const [paymentMethod, setPaymentMethod] = useState<string>('');",
  "const [installments, setInstallments] = useState<number>(1);",
  "const [headerHeight, setHeaderHeight] = useState(96);"
];

statesToRemove.forEach(line => {
  // Be careful with whitespace and newlines
  const regex = new RegExp(line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\n?', 'g');
  content = content.replace(regex, '');
});

// 3. Insert the useAgenda call right after `const navigate = useNavigate();`
const useAgendaCode = `
  const {
    isFilaColetasOpen, setIsFilaColetasOpen,
    isLavanderiaOpen, setIsLavanderiaOpen,
    isNewOrcamentoOpen, setIsNewOrcamentoOpen,
    isSelectionModalOpen, setIsSelectionModalOpen,
    isPastDateBlockedModalOpen, setIsPastDateBlockedModalOpen,
    isReportModalOpen, setIsReportModalOpen,
    isOpenReportModalOpen, setIsOpenReportModalOpen,
    isPhotoGalleryOpen, setIsPhotoGalleryOpen,
    whatsAppModalOpen, setWhatsAppModalOpen,
    idToEditClient, setIdToEditClient,
    copiedServiceId, setCopiedServiceId,
    finishingServiceId, setFinishingServiceId,
    showFinishSuccess, setShowFinishSuccess,
    initialClientForNewOrcamento, setInitialClientForNewOrcamento,
    serviceToChangeTeam, setServiceToChangeTeam,
    servicesToChangeTeam, setServicesToChangeTeam,
    tempSelectedTeamId, setTempSelectedTeamId,
    whatsAppModalService, setWhatsAppModalService,
    whatsAppModalClient, setWhatsAppModalClient,
    whatsAppModalTechnician, setWhatsAppModalTechnician,
    serviceToEdit, setServiceToEdit,
    serviceActionChoice, setServiceActionChoice,
    cancelStep, setCancelStep,
    cancelReason, setCancelReason,
    preSelectedDate, setPreSelectedDate,
    selectedServiceForRework, setSelectedServiceForRework,
    photoGalleryService, setPhotoGalleryService,
    selectedServiceToFinish, setSelectedServiceToFinish,
    paymentMethod, setPaymentMethod,
    installments, setInstallments,
    highlightedServiceId, setHighlightedServiceId,
    highlightedDate, setHighlightedDate,
    selectedSlot, setSelectedSlot,
    showAllHours, setShowAllHours,
    headerHeight, setHeaderHeight
  } = useAgenda();
`;

content = content.replace('const navigate = useNavigate();', 'const navigate = useNavigate();\n' + useAgendaCode);

// 4. Rename Agenda to AgendaContent, and create a new default exported Agenda that wraps it
if (content.includes('export default function Agenda() {')) {
  content = content.replace('export default function Agenda() {', 'function AgendaContent() {');
  content += `\n\nexport default function Agenda() {\n  return (\n    <AgendaProvider>\n      <AgendaContent />\n    </AgendaProvider>\n  );\n}\n`;
}

fs.writeFileSync(targetPath, content);
console.log('Agenda.tsx refactored with AgendaContext successfully!');
