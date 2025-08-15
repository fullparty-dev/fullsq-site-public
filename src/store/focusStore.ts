import { create } from 'zustand';

interface FocusState {
  isEnabled: boolean;
  setEnabled: (enabled: boolean) => void;
  disable: () => void;
  enable: () => void;
}

export const useFocusStore = create<FocusState>((set) => ({
  isEnabled: true,
  setEnabled: (enabled: boolean) => {
    console.log(`🔧 フォーカスイベント: ${enabled ? '有効化' : '無効化'}`);
    set({ isEnabled: enabled });
  },
  disable: () => {
    console.log('🚫 フォーカスイベント: 無効化');
    set({ isEnabled: false });
  },
  enable: () => {
    console.log('✅ フォーカスイベント: 有効化');
    set({ isEnabled: true });
  },
}));
