import { Section, Text } from '@expo/ui/swift-ui';
import { foregroundStyle } from '@expo/ui/swift-ui/modifiers';

export function AboutSection() {
  return (
    <Section title="About">
      <Text>Open iOS AI</Text>
      <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
        Version 1.0.0
      </Text>
    </Section>
  );
}
