import { Button, HStack, Host, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, labelStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal } from 'react-native';

interface InfoModalState {
  visible: boolean;
  title: string;
  content: ReactNode;
}

interface InfoModalContextValue {
  show: (title: string, content: ReactNode) => void;
  hide: () => void;
}

const InfoModalContext = createContext<InfoModalContextValue | null>(null);

export function useInfoModal(): InfoModalContextValue {
  const ctx = useContext(InfoModalContext);
  if (!ctx) {
    throw new Error('useInfoModal must be used within an InfoModalProvider');
  }
  return ctx;
}

export function InfoModalProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<InfoModalState>({
    visible: false,
    title: '',
    content: null,
  });

  const show = useCallback((title: string, content: ReactNode) => {
    setModal({ visible: true, title, content });
  }, []);

  const hide = useCallback(() => {
    setModal((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <InfoModalContext.Provider value={{ show, hide }}>
      {children}
      <Modal
        visible={modal.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={hide}
      >
        <Host style={{ flex: 1 }} useViewportSizeMeasurement>
          <VStack spacing={12} alignment="leading" modifiers={[padding({ all: 16 })]}>
            <HStack spacing={8} alignment="center">
              <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>{modal.title}</Text>
              <Spacer />
              <Button
                label="Close"
                systemImage="xmark.circle.fill"
                onPress={hide}
                modifiers={[buttonStyle('borderless'), labelStyle('iconOnly')]}
              />
            </HStack>
            {modal.content}
            <Spacer />
          </VStack>
        </Host>
      </Modal>
    </InfoModalContext.Provider>
  );
}
