import { Button, Host, List, Section, Text } from '@expo/ui/swift-ui';
import { buttonStyle, font, listStyle } from '@expo/ui/swift-ui/modifiers';
import { Stack, router } from 'expo-router';
import type { SkillLevel } from '@/lib/system-prompt';

const LEVELS: { value: SkillLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export default function WizardStep1Screen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Choose a Level' }} />
      <Host style={{ flex: 1 }}>
        <List modifiers={[listStyle('insetGrouped')]}>
          <Section>
            {LEVELS.map((level) => (
              <Button
                key={level.value}
                onPress={() => router.push(`/chat-creation-wizard/step2?level=${level.value}`)}
                modifiers={[buttonStyle('plain')]}
              >
                <Text modifiers={[font({ size: 17 })]}>{level.label}</Text>
              </Button>
            ))}
          </Section>
        </List>
      </Host>
    </>
  );
}
