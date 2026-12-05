import { MediaItem } from '@/types';

export interface ConversionResult {
  success: boolean;
  outputPath?: string;
  message: string;
}

export class MediaConversionService {
  /**
   * Checks whether native FFmpeg (e.g. ffmpeg-kit-react-native in an EAS Dev Build)
   * is linked in the current runtime. Expo Go does not include native FFmpeg binaries.
   */
  static isNativeFFmpegAvailable(): boolean {
    try {
      // Dynamic check without crashing if native module isn't linked
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('ffmpeg-kit-react-native');
      return Boolean(mod?.FFmpegKit);
    } catch {
      return false;
    }
  }

  static async extractAudioFromVideo(
    item: MediaItem,
    targetFormat: 'mp3' | 'm4a' = 'mp3'
  ): Promise<ConversionResult> {
    if (item.fileType !== 'video') {
      return {
        success: false,
        message: 'Audio extraction is only supported for video files.',
      };
    }

    if (this.isNativeFFmpegAvailable()) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { FFmpegKit, ReturnCode } = require('ffmpeg-kit-react-native');
        const outPath = item.filePath.replace(/\.[^.]+$/, `.${targetFormat}`);
        const codec = targetFormat === 'mp3' ? '-c:a libmp3lame -q:a 2' : '-c:a aac -b:a 192k';
        const session = await FFmpegKit.execute(`-i "${item.filePath}" -vn ${codec} -y "${outPath}"`);
        const rc = await session.getReturnCode();
        if (ReturnCode.isSuccess(rc)) {
          return {
            success: true,
            outputPath: outPath,
            message: `Extracted ${targetFormat.toUpperCase()} audio successfully.`,
          };
        }
        return {
          success: false,
          message: 'FFmpeg returned a non-zero exit code during audio extraction.',
        };
      } catch (err) {
        return {
          success: false,
          message: err instanceof Error ? err.message : 'Native FFmpeg execution failed.',
        };
      }
    }

    return {
      success: false,
      message: 'Audio extraction requires a custom build that includes the native FFmpeg module.',
    };
  }
}
