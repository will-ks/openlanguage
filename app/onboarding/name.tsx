import { Button, Host, Image, Spacer, Text, TextField, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { useColorScheme } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { background, primary, resolveColor } from '@/constants/colors';

export default function NameStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
    const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { username, setUsername } = useOnboarding();

  return (
    <Host
      style={{
        flex: 1,
        backgroundColor: resolveColor(background, scheme),
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: 20,
      }}
    >
      <VStack
        spacing={0}
        modifiers={[
          frame({ maxWidth: Number.MAX_SAFE_INTEGER, maxHeight: Number.MAX_SAFE_INTEGER }),
          padding({ horizontal: 16 }),
        ]}
      >
        <Spacer />

        <VStack spacing={24} alignment="center">
          <Image systemName="person.circle" size={48} color={primary} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>What's Your Name?</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              Optional — the AI will use it to address you
            </Text>
          </VStack>
          <TextField placeholder="Your name" defaultValue={username} onChangeText={setUsername} />
          <Button
            label="Continue"
            onPress={() => router.push('/onboarding/done')}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
