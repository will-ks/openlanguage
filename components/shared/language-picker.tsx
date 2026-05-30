import { Picker, Text } from '@expo/ui/swift-ui';
import { tag } from '@expo/ui/swift-ui/modifiers';
import { LOCALES, type Locale } from '@/constants/locales';

interface LanguagePickerProps {
  selection: string;
  onSelectionChange: (locale: Locale) => void;
  label: string;
}

export function LanguagePicker({ selection, onSelectionChange, label }: LanguagePickerProps) {
  return (
    <Picker
      selection={selection}
      onSelectionChange={(v) => {
        const locale = LOCALES.find((l) => l.code === v);
        if (locale) {
          onSelectionChange(locale);
        }
      }}
      label={label}
    >
      {LOCALES.map((l) => (
        <Text key={l.code} modifiers={[tag(l.code)]}>
          {l.flag} {l.name}
        </Text>
      ))}
    </Picker>
  );
}
