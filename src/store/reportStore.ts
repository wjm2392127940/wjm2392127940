import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ReportData {
  report: string;
  fileName: string;
}

interface ReportStore {
  reportData: ReportData;
  setReportData: (data: ReportData) => void;
  clearReportData: () => void;
  
  uploadedData: string;
  uploadedFileName: string;
  setUploadedData: (data: string, fileName: string) => void;
  clearUploadedData: () => void;
  
  chatMessages: ChatMessage[];
  addChatMessage: (message: ChatMessage) => void;
  clearChatMessages: () => void;
}

export const useReportStore = create<ReportStore>((set) => ({
  reportData: {
    report: '',
    fileName: '',
  },
  setReportData: (data) => set({ reportData: data }),
  clearReportData: () => set({ reportData: { report: '', fileName: '' } }),
  
  uploadedData: '',
  uploadedFileName: '',
  setUploadedData: (data, fileName) => set({ uploadedData: data, uploadedFileName: fileName }),
  clearUploadedData: () => set({ uploadedData: '', uploadedFileName: '' }),
  
  chatMessages: [],
  addChatMessage: (message) => set((state) => ({
    chatMessages: [...state.chatMessages, message],
  })),
  clearChatMessages: () => set({ chatMessages: [] }),
}));
