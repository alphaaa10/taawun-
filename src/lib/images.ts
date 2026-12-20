import imageCompression from "browser-image-compression";
import { APP_CONFIG } from "@/config/app";

export interface CompressedImageResult {
  file: File;
  dataUrl: string;
  sizeKb: number;
}

export async function compressImageClientSide(
  file: File,
): Promise<CompressedImageResult> {
  const compressed = await imageCompression(file, {
    maxSizeMB: APP_CONFIG.imageCompression.maxSizeMB,
    maxWidthOrHeight: APP_CONFIG.imageCompression.maxWidthOrHeight,
    useWebWorker: true,
    fileType: APP_CONFIG.imageCompression.fileType,
  });

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read compressed image"));
    reader.readAsDataURL(compressed);
  });

  return {
    file: compressed,
    dataUrl,
    sizeKb: Math.round(compressed.size / 1024),
  };
}
