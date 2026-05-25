import { Host, List, Section, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, listStyle, tag } from '@expo/ui/swift-ui/modifiers';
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
        <List
          modifiers={[listStyle('insetGrouped')]}
          onSelectionChange={(selection) => {
            if (selection.length > 0) {
              const itemIndex = Number(selection[0]);
              const item = category.items[itemIndex];
              if (item) {
                void handleSelectItem(item.title, item.description, item.aiPrompt);
              }
            }
          }}
        >
          <Section>
            {category.items.map((item, index) => (
              <VStack key={item.title} spacing={2} alignment="leading" modifiers={[tag(index)]}>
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
            ))}
          </Section>
        </List>
      </Host>
    </>
  );
}
