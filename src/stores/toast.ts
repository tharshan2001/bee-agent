import { create } from 'zustand';

export interface Toast { id: number; type: 'success' | 'error' | 'info'; title: string; message?: string }

export const useToasts = create<{ list: Toast[] }>(() => ({ list: [] }));

let next = 1;
export const hideToast = (id: number) => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }));

function show(type: Toast['type'], title: string, message?: string) {
  const id = next++;
  useToasts.setState((s) => ({ list: [...s.list.slice(-2), { id, type, title, message }] }));
  setTimeout(() => hideToast(id), 3000);
}

export const toast = {
  success: (title: string, message?: string) => show('success', title, message),
  error: (title: string, message?: string) => show('error', title, message),
  info: (title: string, message?: string) => show('info', title, message),
};
