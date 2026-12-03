import { create } from 'zustand';

interface InputPreviewState {
  activeId: string | null;
  label: string;
  value: string;
  placeholder: string;
  maxLength: number | null;
  modalCount: number;
  setFocusedInput: (params: {
    id: string;
    label: string;
    value: string;
    placeholder: string;
    maxLength?: number;
  }) => void;
  updateFocusedValue: (id: string, value: string) => void;
  clearFocusedInput: (id: string) => void;
  incrementModalCount: () => void;
  decrementModalCount: () => void;
}

export const useInputPreviewStore = create<InputPreviewState>((set) => ({
  activeId: null,
  label: '',
  value: '',
  placeholder: '',
  maxLength: null,
  modalCount: 0,

  setFocusedInput: ({ id, label, value, placeholder, maxLength }) =>
    set({
      activeId: id,
      label,
      value,
      placeholder,
      maxLength: maxLength ?? null,
    }),

  updateFocusedValue: (id, value) =>
    set((state) => (state.activeId === id ? { value } : state)),

  clearFocusedInput: (id) =>
    set((state) =>
      state.activeId === id
        ? { activeId: null, label: '', value: '', placeholder: '', maxLength: null }
        : state
    ),

  incrementModalCount: () =>
    set((state) => ({ modalCount: state.modalCount + 1 })),

  decrementModalCount: () =>
    set((state) => ({ modalCount: Math.max(0, state.modalCount - 1) })),
}));
