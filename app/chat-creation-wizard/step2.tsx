import { Button, Host, List, Section, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, listStyle } from '@expo/ui/swift-ui/modifiers';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SCENARIOS } from '@/constants/scenarios';
import { createChat } from '@/db/queries';
import { getAllModels } from '@/lib/models';

export default function WizardStep2Screen() {
  const { categoryIndex } = useLocalSearchParams<{ categoryIndex: string }>();
  const db = useSQLiteContext();
  const navigation = useNavigation();

  const idx = Number.parseInt(categoryIndex || '0', 10);
  const category = SCENARIOS[idx];

  if (!category) {
    return null;
  }

  const handleSelectItem = async (title: string, description: string) => {
    const models = await getAllModels(db);
    const defaultModel = models[0]?.id || 'gpt-4o';
    const scenario = { title, description };
    const id = await createChat(db, title, scenario, defaultModel);
    navigation.dispatch(
      CommonActions.reset({
        index: 1,
        routes: [
          { name: '(tabs)' },
          { name: 'chat/[id]', params: { id: id.toString() } },
        ],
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
                key={item.id}
                onPress={() => void handleSelectItem(item.title, item.description)}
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
