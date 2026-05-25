import { Picker, Section, Text } from '@expo/ui/swift-ui';
import { foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { useEffect, useState } from 'react';
import type { ModelOption } from '@/lib/models';
import { getDefaultModelId, setDefaultModelId } from '@/lib/secure-storage';

interface ModelSectionProps {
  allModels: ModelOption[];
}

export function ModelSection({ allModels }: ModelSectionProps) {
  const [defaultModelId, setDefaultModelIdState] = useState<string>('');

  useEffect(() => {
    const load = async () => {
      const saved = await getDefaultModelId();
      setDefaultModelIdState(saved ?? '');
    };
    void load();
  }, []);

  // Re-validate default when model list changes (e.g. after API key save/delete)
  useEffect(() => {
    if (allModels.length === 0) {
      return;
    }

    const validateDefault = async () => {
      const saved = await getDefaultModelId();
      const isValid = saved && allModels.some((m) => m.id === saved);

      if (isValid) {
        return;
      }

      const newDefault = allModels.length > 0 ? (allModels[0]?.id ?? '') : '';
      await setDefaultModelId(newDefault);
      setDefaultModelIdState(newDefault);
    };
    void validateDefault();
  }, [allModels]);

  return (
    <Section
      title="Default Model"
      footer={
        <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
          Used when creating new chats
        </Text>
      }
    >
      {allModels.length > 0 ? (
        <Picker
          selection={defaultModelId}
          onSelectionChange={async (v) => {
            setDefaultModelIdState(v);
            await setDefaultModelId(v);
          }}
          label="Model"
        >
          {allModels.map((m) => (
            <Text key={m.id} modifiers={[tag(m.id)]}>
              {`${m.provider} – ${m.name}`}
            </Text>
          ))}
        </Picker>
      ) : (
        <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
          No models available. Fetch models above first.
        </Text>
      )}
    </Section>
  );
}
