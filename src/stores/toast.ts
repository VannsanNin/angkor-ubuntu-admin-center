import { create } from "zustand";
import type { CommandError } from "@/services/tauri";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

interface ToastState {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, "id">) => number;
  dismiss: (id: number) => void;
  clear: () => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (toast) => {
    const id = nextId++;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    const duration = toast.duration > 0 ? toast.duration : 4200;
    if (duration !== Infinity) {
      window.setTimeout(() => get().dismiss(id), duration);
    }
    return id;
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clear: () => set({ toasts: [] }),
}));

export const toast = {
  success: (title: string, description?: string) =>
    useToastStore.getState().push({ title, description, variant: "success", duration: 4200 }),
  error: (title: string, description?: string) =>
    useToastStore.getState().push({ title, description, variant: "error", duration: 7000 }),
  warning: (title: string, description?: string) =>
    useToastStore.getState().push({ title, description, variant: "warning", duration: 6000 }),
  info: (title: string, description?: string) =>
    useToastStore.getState().push({ title, description, variant: "info", duration: 4200 }),
  fromCommandError: (error: CommandError, title = "Operation failed") =>
    useToastStore.getState().push({
      title,
      description: error.details ? `${error.message} — ${error.details}` : error.message,
      variant: "error",
      duration: 7000,
    }),
};
