import * as DocumentPicker from 'expo-document-picker';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import type { PendingFile } from '@/components/chat/types';

export function useFileAttachments() {
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const fileIdRef = useRef(0);
  const nextFileId = () => ++fileIdRef.current;

  const pickImage = async () => {
    try {
      const { launchImageLibraryAsync, MediaTypeOptions, requestMediaLibraryPermissionsAsync } =
        await import('expo-image-picker');

      const { granted: libraryGranted } = await requestMediaLibraryPermissionsAsync();
      if (!libraryGranted) {
        return;
      }

      const result = await launchImageLibraryAsync({
        mediaTypes: MediaTypeOptions.Images,
        base64: true,
        quality: 0.8,
        multiple: true,
      });

      if (!result.canceled) {
        const newFiles = result.assets
          .filter((asset) => asset.base64 != null)
          .map((asset) => ({
            id: nextFileId(),
            type: 'file' as const,
            mediaType: 'image/jpeg',
            url: `data:image/jpeg;base64,${asset.base64}`,
            filename: 'photo.jpg',
          }));
        setPendingFiles((prev) => [...prev, ...newFiles]);
      }
    } catch (err) {
      console.error('[pickImage]:', err);
      Alert.alert('Error', 'Failed to open image picker. Please try again.');
    }
  };

  const takePhoto = async () => {
    try {
      const { launchCameraAsync, MediaTypeOptions, requestCameraPermissionsAsync } = await import(
        'expo-image-picker'
      );

      const { granted: cameraGranted } = await requestCameraPermissionsAsync();
      if (!cameraGranted) {
        return;
      }

      const result = await launchCameraAsync({
        mediaTypes: MediaTypeOptions.Images,
        base64: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0] && result.assets[0].base64) {
        const asset = result.assets[0];
        setPendingFiles((prev) => [
          ...prev,
          {
            id: nextFileId(),
            type: 'file' as const,
            mediaType: 'image/jpeg',
            url: `data:image/jpeg;base64,${asset.base64}`,
            filename: 'photo.jpg',
          },
        ]);
      }
    } catch (err) {
      console.error('[takePhoto]:', err);
      Alert.alert('Error', 'Failed to open camera. Please try again.');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        base64: true,
        multiple: true,
      });
      if (!result.canceled) {
        const newFiles = result.assets.map((asset) => {
          const mimeType = asset.mimeType || 'application/octet-stream';
          return {
            id: nextFileId(),
            type: 'file' as const,
            mediaType: mimeType,
            url: `data:${mimeType};base64,${asset.base64}`,
            filename: asset.name,
          };
        });
        setPendingFiles((prev) => [...prev, ...newFiles]);
      }
    } catch (err) {
      console.error('Document picker error:', err);
    }
  };

  const removeFile = (id: number) => {
    setPendingFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const clearFiles = () => {
    setPendingFiles([]);
  };

  return {
    pendingFiles,
    pickImage,
    takePhoto,
    pickDocument,
    removeFile,
    clearFiles,
  };
}
