/**
 * Ambient module declarations for expo-image-picker.
 *
 * These types cover only the subset of the API used in this project
 * (lazy-loaded via dynamic `import()`). If expo-image-picker is later
 * added as a full dependency with its own type definitions, this file
 * can be removed.
 */
declare module 'expo-image-picker' {
  export enum MediaTypeOptions {
    All = 'All',
    Videos = 'Videos',
    Images = 'Images',
  }

  export interface ImagePickerAsset {
    uri: string;
    base64: string | null;
    width: number;
    height: number;
    fileName: string | null;
    mimeType: string | null;
    fileSize: number | null;
    exif: Record<string, unknown> | null;
  }

  export interface ImagePickerResult {
    canceled: boolean;
    assets: ImagePickerAsset[];
  }

  export interface ImagePickerOptions {
    mediaTypes?: MediaTypeOptions;
    base64?: boolean;
    quality?: number;
    allowsMultipleSelection?: boolean;
    /** @deprecated Use allowsMultipleSelection instead */
    multiple?: boolean;
  }

  export interface CameraOptions {
    mediaTypes?: MediaTypeOptions;
    base64?: boolean;
    quality?: number;
  }

  export interface PermissionResponse {
    granted: boolean;
    canAskAgain: boolean;
    expires?: string;
    status: 'granted' | 'undetermined' | 'denied';
  }

  export function launchImageLibraryAsync(
    options?: ImagePickerOptions,
  ): Promise<ImagePickerResult>;

  export function launchCameraAsync(
    options?: CameraOptions,
  ): Promise<ImagePickerResult>;

  export function requestMediaLibraryPermissionsAsync(): Promise<PermissionResponse>;
  export function requestCameraPermissionsAsync(): Promise<PermissionResponse>;
}
