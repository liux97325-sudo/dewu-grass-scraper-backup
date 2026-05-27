import { create } from 'zustand';
import type { ProductItem, TaskStatus } from '../../shared/types';

interface AppState {
  currentPage: 'demo' | 'search' | 'results';
  demoData: ProductItem[];
  searchResults: ProductItem[];
  currentTask: TaskStatus | null;
  taskId: string | null;
  selectedProduct: ProductItem | null;
  isLoading: boolean;
  sortBy: 'compositeScore' | 'likes' | 'comments' | 'views';
  
  setCurrentPage: (page: 'demo' | 'search' | 'results') => void;
  setDemoData: (data: ProductItem[]) => void;
  setSearchResults: (data: ProductItem[]) => void;
  setCurrentTask: (task: TaskStatus | null) => void;
  setTaskId: (id: string | null) => void;
  setSelectedProduct: (product: ProductItem | null) => void;
  setIsLoading: (loading: boolean) => void;
  setSortBy: (sort: 'compositeScore' | 'likes' | 'comments' | 'views') => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentPage: 'demo',
  demoData: [],
  searchResults: [],
  currentTask: null,
  taskId: null,
  selectedProduct: null,
  isLoading: false,
  sortBy: 'compositeScore',
  
  setCurrentPage: (page) => set({ currentPage: page }),
  setDemoData: (data) => set({ demoData: data }),
  setSearchResults: (data) => set({ searchResults: data }),
  setCurrentTask: (task) => set({ currentTask: task }),
  setTaskId: (id) => set({ taskId: id }),
  setSelectedProduct: (product) => set({ selectedProduct: product }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setSortBy: (sort) => set({ sortBy: sort }),
}));
