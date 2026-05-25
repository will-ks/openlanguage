import { Host, List, Section, Text } from '@expo/ui/swift-ui';
import { font, listStyle, tag } from '@expo/ui/swift-ui/modifiers';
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
        <List
          modifiers={[listStyle('insetGrouped')]}
          onSelectionChange={(selection) => {
            if (selection.length > 0) {
              router.push(`/chat-creation-wizard/step2?level=${selection[0]}`);
            }
          }}
        >
          <Section>
            {LEVELS.map((level) => (
              <Text key={level.value} modifiers={[tag(level.value), font({ size: 17 })]}>
                {level.label}
              </Text>
            ))}
          </Section>
        </List>
      </Host>
    </>
  );
}
