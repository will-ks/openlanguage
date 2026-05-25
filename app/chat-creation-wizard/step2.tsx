import { Host, List, Section, Text } from '@expo/ui/swift-ui';
import { font, listStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { SCENARIOS } from '@/constants/scenarios';
import type { SkillLevel } from '@/lib/system-prompt';

export default function WizardStep2Screen() {
  const { level } = useLocalSearchParams<{ level: string }>();
  const skillLevel = (level ?? 'beginner') as SkillLevel;

  const levelData = SCENARIOS.find((l) => l.level === skillLevel);
  const scenarios = levelData?.scenarios ?? [];

  return (
    <>
      <Stack.Screen options={{ title: 'Choose a Scenario' }} />
      <Host style={{ flex: 1 }}>
        <List
          modifiers={[listStyle('insetGrouped')]}
          onSelectionChange={(selection) => {
            if (selection.length > 0) {
              const index = Number(selection[0]);
              router.push(`/chat-creation-wizard/step3?level=${skillLevel}&categoryIndex=${index}`);
            }
          }}
        >
          <Section>
            {scenarios.map((scenario, index) => (
              <Text key={scenario.category} modifiers={[tag(index), font({ size: 17 })]}>
                {scenario.category}
              </Text>
            ))}
          </Section>
        </List>
      </Host>
    </>
  );
}
