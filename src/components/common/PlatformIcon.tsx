import { Globe } from 'lucide-react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { PlatformShortcut } from '@/constants/platforms';

// Local vector marks stay sharp on every screen density and work offline.
const marks = {
  youtube: <Path fillRule="evenodd" d="M22.4 6.1c-.3-1.2-1.2-2.1-2.4-2.4C18 3.2 12 3.2 12 3.2s-6 0-8 .5C2.8 4 1.9 4.9 1.6 6.1 1 8.2 1 12 1 12s0 3.8.6 5.9c.3 1.2 1.2 2.1 2.4 2.4 2 .5 8 .5 8 .5s6 0 8-.5c1.2-.3 2.1-1.2 2.4-2.4.6-2.1.6-5.9.6-5.9s0-3.8-.6-5.9ZM9.5 8l7 4-7 4Z" />,
  instagram: <>
    <Rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="#fff" strokeWidth="2" fill="none" />
    <Circle cx="12" cy="12" r="4.5" stroke="#fff" strokeWidth="2" fill="none" />
    <Circle cx="17.8" cy="6.4" r="1.3" />
  </>,
  facebook: <Path d="M14.5 23v-9h3.1l.5-3.6h-3.6V8.1c0-1 .3-1.8 1.9-1.8h1.9V3.1c-.4-.1-1.6-.2-2.9-.2-3 0-5 1.8-5 5.1v2.4H7V14h3.4v9z" />,
  tiktok: <Path d="M14 2h3.4c.3 2.6 1.8 4.4 4.6 4.8v3.5a9 9 0 0 1-4.5-1.6v7.5a6.8 6.8 0 1 1-6.8-6.8h.9v3.6a3.3 3.3 0 1 0 2.4 3.2z" />,
  x: <Path fillRule="evenodd" d="M2 2h5.8l5.5 7.4L19.6 2h2.2l-7.5 8.8L22 22h-5.8l-6.1-8.5L2.8 22H.6l8.5-9.9zm3.3 1.7 11.8 16.6h1.8L7 3.7z" />,
  pinterest: <Path d="M12.8 1.8c-5.4 0-9 3.6-9 8.4 0 3 1.6 5.1 3.6 5.8l.6-2.4c-.8-.7-1.3-1.9-1.3-3.3 0-3.2 2.4-5.9 6-5.9 3.1 0 5 2 5 4.9 0 3.6-1.6 6.5-4 6.5-1.3 0-2.1-1-1.8-2.3.4-1.5 1.1-3.2 1.1-4.4 0-1-.5-1.8-1.6-1.8-1.3 0-2.3 1.4-2.3 3.2 0 1.2.4 2 .4 2L7.7 20c-.2 1 0 3.1 0 3.1s1.5-1.7 2-3l1-3.7c.6 1 1.8 1.7 3.3 1.7 4.2 0 7.2-3.9 7.2-9.1 0-4-3.2-7.2-8.4-7.2z" />,
  vimeo: <Path d="m1 8 1.1 1.5c1.4-1 2.1-1.2 2.6-.1.8 1.6 1.4 5.1 2.2 8.3.8 3 2.1 4.2 3.8 4.2 2.8 0 6.4-4.1 9-8.2 2.1-3.3 4.4-8.6 2.6-10.3-2.5-2.4-7.5-.4-9 4.7 2.2-.8 3.6-.5 3.3 1.5-.2 1.8-2.8 5.9-4 5.9-.8 0-1.2-1.6-1.7-4.2-.5-2.7-.7-6-1.7-7.2C7.4 1.7 4.5 4.8 1 8z" />,
};

export function PlatformIcon({ name }: { name: PlatformShortcut['iconName'] }) {
  if (name === 'more') return <Globe size={26} color="#fff" />;
  return <Svg width={27} height={27} viewBox="0 0 24 24" fill="#fff">{marks[name]}</Svg>;
}
