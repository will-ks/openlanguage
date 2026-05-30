# OpenLanguage

This is an app for language learning with AI models on iOS, built with Expo SDK 55 and @expo/ui. 
It features a chat interface, settings screen for API keys, and file upload capabilities. 
The app uses a self-contained AI SDK pattern with DirectChatTransport for API communication.

It targets iOS only, leveraging SwiftUI-like APIs from @expo/ui for a modern, native feel.

# Architecture

- **ChatScreen**: Main chat interface, handles message display and input
- **SettingsScreen**: Allows users to input and save API keys
- **AI SDK**: Self-contained module for managing API interactions
- **DirectChatTransport**: Handles network communication with provider APIs
- **SQLite Storage**: Persists messages and settings locally
- **@expo/ui Components**: Used for building the UI with modern SwiftUI-like APIs