import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Heart,
  MoreVertical,
  Music,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useMediaStore } from '@/store/useMediaStore';
import { Gradients, Radii, Spacing, Typography } from '@/theme/tokens';
import { formatDuration } from '@/utils/formatters';
import { FileActionSheet } from '@/components/media/FileActionSheet';

const SPEEDS = [1.0, 1.25, 1.5, 2.0, 0.75];

export default function AudioPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const items = useMediaStore((s) => s.items);
  const toggleFavorite = useMediaStore((s) => s.toggleFavorite);
  const tracks = items.filter((i) => i.fileType === 'audio');
  const item = items.find((i) => i.id === id);

  const player = useAudioPlayer(item?.filePath || null);
  const status = useAudioPlayerStatus(player);

  const [repeat, setRepeat] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [barWidth, setBarWidth] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    player.play();
  }, [player]);

  useEffect(() => {
    player.setPlaybackRate(SPEEDS[speedIdx]);
  }, [player, speedIdx]);

  if (!item) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Pressable onPress={() => router.back()} style={{ padding: Spacing.lg }}>
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary }}>Audio file not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentIdx = tracks.findIndex((t) => t.id === item.id);
  const duration = status.duration || item.durationSeconds || 0;
  const currentTime = status.currentTime || 0;
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const playAdjacent = (delta: number) => {
    if (tracks.length <= 1 || currentIdx < 0) return;
    const nextIdx = shuffle
      ? Math.floor(Math.random() * tracks.length)
      : (currentIdx + delta + tracks.length) % tracks.length;
    router.replace({ pathname: '/media/audio/[id]', params: { id: tracks[nextIdx].id } } as Href);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {item.fileName}
        </Text>
        <Pressable onPress={() => setSheetOpen(true)} hitSlop={10}>
          <MoreVertical size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.artworkArea}>
        <LinearGradient colors={[...Gradients.audioArtwork]} style={styles.artwork}>
          <Music size={84} color="#FFFFFF" />
        </LinearGradient>

        <Text style={[styles.trackTitle, { color: colors.text }]} numberOfLines={2}>
          {item.fileName.replace(/\.[^.]+$/, '')}
        </Text>
        <Text style={[styles.artist, { color: colors.textSecondary }]}>
          {item.artist || 'Downloaded Audio'}
        </Text>
      </View>

      {/* Seekbar */}
      <View style={styles.seekSection}>
        <Pressable
          onLayout={(e) => setBarWidth(Math.max(1, e.nativeEvent.layout.width))}
          onPress={(e) => {
            if (duration <= 0) return;
            const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / barWidth));
            player.seekTo(ratio * duration);
          }}
          style={styles.seekHit}
        >
          <View style={[styles.seekTrack, { backgroundColor: colors.border }]}>
            <LinearGradient
              colors={[...Gradients.progress]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.seekFill, { width: `${progress * 100}%` }]}
            />
            <View style={[styles.seekThumb, { left: `${progress * 100}%` }]} />
          </View>
        </Pressable>
        <View style={styles.timeRow}>
          <Text style={[styles.timeText, { color: colors.textSecondary }]}>
            {formatDuration(currentTime)}
          </Text>
          <Text style={[styles.timeText, { color: colors.textSecondary }]}>
            {formatDuration(duration)}
          </Text>
        </View>
      </View>

      {/* Transport Controls */}
      <View style={styles.transport}>
        <Pressable onPress={() => setShuffle((s) => !s)} hitSlop={10}>
          <Shuffle size={20} color={shuffle ? colors.primary : colors.textSecondary} />
        </Pressable>
        <Pressable onPress={() => playAdjacent(-1)} hitSlop={10}>
          <SkipBack size={26} color={colors.text} fill={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => (status.playing ? player.pause() : player.play())}
          style={styles.playBtn}
        >
          {status.playing ? (
            <Pause size={28} color="#080812" fill="#080812" />
          ) : (
            <Play size={28} color="#080812" fill="#080812" />
          )}
        </Pressable>
        <Pressable onPress={() => playAdjacent(1)} hitSlop={10}>
          <SkipForward size={26} color={colors.text} fill={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => {
            const next = !repeat;
            setRepeat(next);
            Object.assign(player, { loop: next });
          }}
          hitSlop={10}
        >
          <Repeat size={20} color={repeat ? colors.primary : colors.textSecondary} />
        </Pressable>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomBar}>
        <Pressable onPress={() => toggleFavorite(item.id)} hitSlop={10}>
          <Heart
            size={22}
            color={item.isFavorite ? colors.accentOrange : colors.textSecondary}
            fill={item.isFavorite ? colors.accentOrange : 'transparent'}
          />
        </Pressable>
        <Pressable
          onPress={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
          style={[styles.speedBadge, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={[styles.speedText, { color: colors.text }]}>
            {SPEEDS[speedIdx]}x
          </Text>
        </Pressable>
      </View>

      <FileActionSheet item={sheetOpen ? item : null} onClose={() => setSheetOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  headerTitle: { ...Typography.bodySemibold, flex: 1, textAlign: 'center' },
  artworkArea: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  artwork: {
    width: 240,
    height: 240,
    borderRadius: Radii.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  trackTitle: { ...Typography.h1, textAlign: 'center' },
  artist: { ...Typography.body },
  seekSection: { paddingHorizontal: Spacing.xl },
  seekHit: { paddingVertical: 12 },
  seekTrack: { height: 4, borderRadius: 2, position: 'relative' },
  seekFill: { height: 4, borderRadius: 2 },
  seekThumb: {
    position: 'absolute',
    top: -5,
    marginLeft: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { fontSize: 12, fontVariant: ['tabular-nums'] },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: Spacing.lg,
  },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: Spacing.xl,
  },
  speedBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  speedText: { ...Typography.captionMedium },
});
