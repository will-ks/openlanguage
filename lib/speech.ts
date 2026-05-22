import * as Speech from "expo-speech";
import {getTargetLanguage, getTtsVoice} from "@/lib/secure-storage";

export const speak = async (text: string) => {
    const voice = (await getTtsVoice()) ?? undefined;
    const targetLocale = await getTargetLanguage();
   return Speech.speak(text, {
       language: targetLocale?.code.split('-')[0],
       voice
   })
}