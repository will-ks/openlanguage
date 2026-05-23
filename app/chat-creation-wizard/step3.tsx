import { Button, Host, List, Section, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, listStyle } from '@expo/ui/swift-ui/modifiers';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SCENARIOS } from '@/constants/scenarios';
import { createChat } from '@/db/queries';
import type { Scenario, SkillLevel } from '@/lib/system-prompt';

export default function WizardStep3Screen() {
  const { categoryIndex, level } = useLocalSearchParams<{ categoryIndex: string; level: string }>();
  const db = useSQLiteContext();
  const navigation = useNavigation();

  const skillLevel = (level ?? 'beginner') as SkillLevel;
  const idx = Number.parseInt(categoryIndex || '0', 10);
  const levelData = SCENARIOS.find((l) => l.level === skillLevel);
  const category = levelData?.scenarios[idx];

  if (!category) {
    return null;
  }

  const handleSelectItem = async (title: string, description: string, aiPrompt: string) => {
    const scenario: Scenario = { level: skillLevel, title, description, aiPrompt };
    const id = await createChat(db, title, scenario);
    navigation.dispatch(
      CommonActions.reset({
        index: 1,
        routes: [{ name: '(tabs)' }, { name: 'chat/[id]', params: { id: id.toString() } }],
      }),
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: category.category }} />
      <Host style={{ flex: 1 }}>
        <List modifiers={[listStyle('insetGrouped')]}>
          <Section>
            {category.items.map((item) => (
              <Button
                key={item.title}
                onPress={() => void handleSelectItem(item.title, item.description, item.aiPrompt)}
                modifiers={[buttonStyle('plain')]}
              >
                <VStack spacing={2} alignment="leading">
                  <Text modifiers={[font({ size: 17, weight: 'medium' })]}>{item.title}</Text>
                  <Text
                    modifiers={[
                      font({ size: 13 }),
                      foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                    ]}
                  >
                    {item.description}
                  </Text>
                </VStack>
              </Button>
            ))}
          </Section>
        </List>
      </Host>
    </>
  );
}
