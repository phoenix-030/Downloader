import { Href, useRouter } from 'expo-router';
import { MediaItem } from '@/types';

type AppRouter = ReturnType<typeof useRouter>;

export function openMediaItem(router: AppRouter, item: MediaItem): void {
  if (item.fileType === 'video') {
    router.push({ pathname: '/media/video/[id]', params: { id: item.id } } as Href);
  } else if (item.fileType === 'audio') {
    router.push({ pathname: '/media/audio/[id]', params: { id: item.id } } as Href);
  } else if (item.fileType === 'image') {
    router.push({ pathname: '/media/image/[id]', params: { id: item.id } } as Href);
  } else {
    router.push({ pathname: '/media/info/[id]', params: { id: item.id } } as Href);
  }
}
