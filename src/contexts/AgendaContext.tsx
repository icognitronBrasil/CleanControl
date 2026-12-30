import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Client, Service, TeamMember } from '../types';

interface AgendaContextType {
  // Modal visibility
  isFilaColetasOpen: boolean; setIsFilaColetasOpen: (v: boolean) => void;
  isLavanderiaOpen: boolean; setIsLavanderiaOpen: (v: boolean) => void;
  isNewOrcamentoOpen: boolean; setIsNewOrcamentoOpen: (v: boolean) => void;
  isSelectionModalOpen: boolean; setIsSelectionModalOpen: (v: boolean) => void;
  isPastDateBlockedModalOpen: boolean; setIsPastDateBlockedModalOpen: (v: boolean) => void;
  isReportModalOpen: boolean; setIsReportModalOpen: (v: boolean) => void;
  isOpenReportModalOpen: boolean; setIsOpenReportModalOpen: (v: boolean) => void;
  isPhotoGalleryOpen: boolean; setIsPhotoGalleryOpen: (v: boolean) => void;
  whatsAppModalOpen: boolean; setWhatsAppModalOpen: (v: boolean) => void;

  // Modal Payloads
  idToEditClient: number | null; setIdToEditClient: (v: number | null) => void;
  copiedServiceId: number | null; setCopiedServiceId: (v: number | null) => void;
  finishingServiceId: number | null; setFinishingServiceId: (v: number | null) => void;
  showFinishSuccess: boolean; setShowFinishSuccess: (v: boolean) => void;
  initialClientForNewOrcamento: Client | null; setInitialClientForNewOrcamento: (v: Client | null) => void;
  serviceToChangeTeam: Service | null; setServiceToChangeTeam: (v: Service | null) => void;
  servicesToChangeTeam: Service[] | null; setServicesToChangeTeam: (v: Service[] | null) => void;
  tempSelectedTeamId: number | null; setTempSelectedTeamId: (v: number | null) => void;
  whatsAppModalService: Service | null; setWhatsAppModalService: (v: Service | null) => void;
  whatsAppModalClient: Client | null; setWhatsAppModalClient: (v: Client | null) => void;
  whatsAppModalTechnician: TeamMember | null; setWhatsAppModalTechnician: (v: TeamMember | null) => void;
  serviceToEdit: Service | null; setServiceToEdit: (v: Service | null) => void;
  serviceActionChoice: Service | null; setServiceActionChoice: (v: Service | null) => void;
  cancelStep: 'decision' | 'reason' | 'confirmation'; setCancelStep: (v: 'decision' | 'reason' | 'confirmation') => void;
  cancelReason: string; setCancelReason: (v: string) => void;
  preSelectedDate: Date | null; setPreSelectedDate: (v: Date | null) => void;
  selectedServiceForRework: Service | null; setSelectedServiceForRework: (v: Service | null) => void;
  photoGalleryService: Service | null; setPhotoGalleryService: (v: Service | null) => void;
  selectedServiceToFinish: Service | null; setSelectedServiceToFinish: (v: Service | null) => void;
  paymentMethod: string; setPaymentMethod: (v: string) => void;
  installments: number; setInstallments: (v: number) => void;

  // UI States
  highlightedServiceId: number | null; setHighlightedServiceId: (v: number | null) => void;
  highlightedDate: Date | null; setHighlightedDate: (v: Date | null) => void;
  selectedSlot: { hour: number, date: Date } | null; setSelectedSlot: (v: { hour: number, date: Date } | null) => void;
  showAllHours: boolean; setShowAllHours: (v: boolean) => void;
  headerHeight: number; setHeaderHeight: (v: number) => void;
}

const AgendaContext = createContext<AgendaContextType | undefined>(undefined);

export function AgendaProvider({ children }: { children: ReactNode }) {
  const [isFilaColetasOpen, setIsFilaColetasOpen] = useState(false);
  const [isLavanderiaOpen, setIsLavanderiaOpen] = useState(false);
  const [isNewOrcamentoOpen, setIsNewOrcamentoOpen] = useState(false);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [isPastDateBlockedModalOpen, setIsPastDateBlockedModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isOpenReportModalOpen, setIsOpenReportModalOpen] = useState(false);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);

  const [idToEditClient, setIdToEditClient] = useState<number | null>(null);
  const [copiedServiceId, setCopiedServiceId] = useState<number | null>(null);
  const [finishingServiceId, setFinishingServiceId] = useState<number | null>(null);
  const [showFinishSuccess, setShowFinishSuccess] = useState(false);
  const [initialClientForNewOrcamento, setInitialClientForNewOrcamento] = useState<any>(null);
  const [serviceToChangeTeam, setServiceToChangeTeam] = useState<any | null>(null);
  const [servicesToChangeTeam, setServicesToChangeTeam] = useState<any[] | null>(null);
  const [tempSelectedTeamId, setTempSelectedTeamId] = useState<number | null>(null);
  const [whatsAppModalService, setWhatsAppModalService] = useState<any | null>(null);
  const [whatsAppModalClient, setWhatsAppModalClient] = useState<any | null>(null);
  const [whatsAppModalTechnician, setWhatsAppModalTechnician] = useState<any | null>(null);
  const [serviceToEdit, setServiceToEdit] = useState<any | null>(null);
  const [serviceActionChoice, setServiceActionChoice] = useState<any | null>(null);
  const [cancelStep, setCancelStep] = useState<'decision' | 'reason' | 'confirmation'>('decision');
  const [cancelReason, setCancelReason] = useState("");
  const [preSelectedDate, setPreSelectedDate] = useState<Date | null>(null);
  const [selectedServiceForRework, setSelectedServiceForRework] = useState<any | null>(null);
  const [photoGalleryService, setPhotoGalleryService] = useState<any | null>(null);
  const [selectedServiceToFinish, setSelectedServiceToFinish] = useState<any | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [installments, setInstallments] = useState<number>(1);

  const [highlightedServiceId, setHighlightedServiceId] = useState<number | null>(null);
  const [highlightedDate, setHighlightedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{ hour: number, date: Date } | null>(null);
  const [showAllHours, setShowAllHours] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(96);

  const value = {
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
  };

  return (
    <AgendaContext.Provider value={value}>
      {children}
    </AgendaContext.Provider>
  );
}

export function useAgenda() {
  const context = useContext(AgendaContext);
  if (context === undefined) {
    throw new Error('useAgenda must be used within an AgendaProvider');
  }
  return context;
}
