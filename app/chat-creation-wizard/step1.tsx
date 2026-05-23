import { Button, Host, List, Section, Text } from '@expo/ui/swift-ui';
import { buttonStyle, font, listStyle } from '@expo/ui/swift-ui/modifiers';
import { Stack, router } from 'expo-router';
import { SCENARIOS } from '@/constants/scenarios';

export default function WizardStep1Screen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Choose a Scenario' }} />
      <Host style={{ flex: 1 }}>
        <List modifiers={[listStyle('insetGrouped')]}>
          <Section>
            {SCENARIOS.map((scenario, index) => (
              <Button
                key={scenario.category}
                onPress={() => router.push(`/chat-creation-wizard/step2?categoryIndex=${index}`)}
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
