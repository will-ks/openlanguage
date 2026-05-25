import { Form, Host } from '@expo/ui/swift-ui';
import { listStyle } from '@expo/ui/swift-ui/modifiers';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from '@/components/settings/about-section';
import { ModelSection } from '@/components/settings/model-section';
import { ProviderConfigSection } from '@/components/settings/provider-config-section';
import { TtsSection } from '@/components/settings/tts-section';
import type { ModelOption } from '@/lib/models';
import { getAllModels } from '@/lib/models';
import { getCurrentLocale } from '@/lib/locales';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [allModels, setAllModels] = useState<ModelOption[]>([]);

  const loadModels = useCallback(async () => {
    const models = await getAllModels(db);
    setAllModels(models);
  }, [db]);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  return (
    <Host style={{ flex: 1 }} useViewportSizeMeasurement>
      <Form modifiers={[listStyle('insetGrouped')]}>
        <ProviderConfigSection onModelsUpdated={setAllModels} />
        <ModelSection allModels={allModels} />
        <TtsSection locale={getCurrentLocale()} />
        <AboutSection />
      </Form>
    </Host>
  );
}
