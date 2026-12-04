import { useInputPreviewStore } from '@/store/useInputPreviewStore';

describe('useInputPreviewStore', () => {
  beforeEach(() => {
    useInputPreviewStore.setState({
      activeId: null,
      label: '',
      value: '',
      placeholder: '',
      maxLength: null,
      modalCount: 0,
    });
  });

  test('updates value only for currently focused input and clears on empty string', () => {
    const store = useInputPreviewStore.getState();
    store.setFocusedInput({
      id: 'comment-input',
      label: 'Tulis Komentar',
      value: 'Halo',
      placeholder: 'Tulis komentar...',
      maxLength: 140,
    });

    // Unfocused input ID should be ignored
    useInputPreviewStore.getState().updateFocusedValue('other-input', 'Abai');
    expect(useInputPreviewStore.getState().value).toBe('Halo');

    // Focused input programmatic clear updates preview bar immediately
    useInputPreviewStore.getState().updateFocusedValue('comment-input', '');
    expect(useInputPreviewStore.getState().value).toBe('');
    expect(useInputPreviewStore.getState().activeId).toBe('comment-input');
  });

  test('clearFocusedInput resets state only when activeId matches', () => {
    useInputPreviewStore.getState().setFocusedInput({
      id: 'search-input',
      label: 'Cari Arsip',
      value: 'kopi',
      placeholder: 'Cari...',
    });

    useInputPreviewStore.getState().clearFocusedInput('other-input');
    expect(useInputPreviewStore.getState().activeId).toBe('search-input');

    useInputPreviewStore.getState().clearFocusedInput('search-input');
    expect(useInputPreviewStore.getState().activeId).toBeNull();
    expect(useInputPreviewStore.getState().value).toBe('');
  });
});
