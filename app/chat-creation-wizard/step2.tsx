import { Button, Host, List, Section, Text } from '@expo/ui/swift-ui';
import { buttonStyle, font, listStyle } from '@expo/ui/swift-ui/modifiers';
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
        <List modifiers={[listStyle('insetGrouped')]}>
          <Section>
            {scenarios.map((scenario, index) => (
              <Button
                key={scenario.category}
                onPress={() =>
                  router.push(
                    `/chat-creation-wizard/step3?level=${skillLevel}&categoryIndex=${index}`,
                  )
                }
                modifiers={[buttonStyle('plain')]}
              >
                <Text modifiers={[font({ size: 17 })]}>{scenario.category}</Text>
              </Button>
            ))}
          </Section>
        </List>
      </Host>
    </>
  );
}
