import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEvent } from 'expo';
import {
  ArrowLeft,
  Lock,
  Maximize2,
  MoreVertical,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Unlock,
} from 'lucide-react-native';
import { useMediaStore } from '@/store/useMediaStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatDuration } from '@/utils/formatters';
import { FileActionSheet } from '@/components/media/FileActionSheet';

const SPEEDS = [0.5, 1.0, 1.25, 1.5, 2.0];

export default function VideoPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const items = useMediaStore((s) => s.items);
  const videos = items.filter((i) => i.fileType === 'video');
  const item = items.find((i) => i.id === id);

  const videoViewRef = useRef<VideoView>(null);
  const [locked, setLocked] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [barWidth, setBarWidth] = useState(1);

  const player = useVideoPlayer(item?.filePath || null, (p) => {
    p.timeUpdateEventInterval = 0.5;
    p.play();
  });

  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const timeUpdate = useEvent(player, 'timeUpdate', {
    currentTime: player.currentTime,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  useEffect(() => {
    Object.assign(player, { playbackRate: SPEEDS[speedIndex] });
  }, [player, speedIndex]);

  if (!item) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#000' }]}>
        <Pressable onPress={() => router.back()} style={styles.backFallback}>
          <ArrowLeft size={22} color="#FFF" />
          <Text style={{ color: '#FFF' }}>Video not found</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const currentIdx = videos.findIndex((v) => v.id === item.id);
  const duration = player.duration || item.durationSeconds || 0;
  const currentTime = timeUpdate.currentTime || 0;
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const playAdjacent = (delta: number) => {
    if (videos.length <= 1 || currentIdx < 0) return;
    const nextIdx = (currentIdx + delta + videos.length) % videos.length;
    router.replace({ pathname: '/media/video/[id]', params: { id: videos[nextIdx].id } } as Href);
  };

  return (
    <View style={styles.container}>
      <Pressable style={styles.videoPress} onPress={() => setControlsVisible((v) => !v)}>
        <VideoView
          ref={videoViewRef}
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls={false}
        />
      </Pressable>

      {controlsVisible && (
        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          {/* Top Bar */}
          {!locked ? (
            <View style={styles.topBar}>
              <Pressable onPress={() => router.back()} hitSlop={10}>
                <ArrowLeft size={22} color="#FFFFFF" />
              </Pressable>
              <Text style={styles.title} numberOfLines={1}>
                {item.fileName}
              </Text>
              <Pressable onPress={() => setSheetOpen(true)} hitSlop={10}>
                <MoreVertical size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : (
            <View style={styles.topBar} />
          )}

          {/* Center Transport */}
          {!locked && (
            <View style={styles.centerControls}>
              <Pressable onPress={() => playAdjacent(-1)} hitSlop={12}>
                <SkipBack size={30} color="#FFFFFF" fill="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() => (isPlaying ? player.pause() : player.play())}
                style={styles.playCircle}
              >
                {isPlaying ? (
                  <Pause size={30} color="#FFFFFF" fill="#FFFFFF" />
                ) : (
                  <Play size={30} color="#FFFFFF" fill="#FFFFFF" />
                )}
              </Pressable>
              <Pressable onPress={() => playAdjacent(1)} hitSlop={12}>
                <SkipForward size={30} color="#FFFFFF" fill="#FFFFFF" />
              </Pressable>
            </View>
          )}

          {/* Bottom Controls */}
          <View style={styles.bottomArea}>
            {!locked && (
              <>
                <Pressable
                  onLayout={(e) => setBarWidth(Math.max(1, e.nativeEvent.layout.width))}
                  onPress={(e) => {
                    if (duration <= 0) return;
                    const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / barWidth));
                    player.seekBy(ratio * duration - currentTime);
                  }}
                  style={styles.seekHitArea}
                >
                  <View style={styles.seekTrack}>
                    <View
                      style={[
                        styles.seekFill,
                        { width: `${progress * 100}%`, backgroundColor: colors.primary },
                      ]}
                    />
                    <View style={[styles.seekThumb, { left: `${progress * 100}%` }]} />
                  </View>
                </Pressable>

                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>{formatDuration(currentTime)}</Text>
                  <Text style={styles.timeText}>{formatDuration(duration)}</Text>
                </View>
              </>
            )}

            <View style={styles.bottomButtons}>
              <Pressable onPress={() => setLocked((l) => !l)} hitSlop={10}>
                {locked ? (
                  <Lock size={20} color={colors.accentOrange} />
                ) : (
                  <Unlock size={20} color="#FFFFFF" />
                )}
              </Pressable>

              {!locked && (
                <Pressable
                  onPress={() => setSpeedIndex((i) => (i + 1) % SPEEDS.length)}
                  style={styles.speedPill}
                >
                  <Text style={styles.speedText}>{SPEEDS[speedIndex].toFixed(1)}x</Text>
                </Pressable>
              )}

              {!locked ? (
                <Pressable onPress={() => videoViewRef.current?.enterFullscreen()} hitSlop={10}>
                  <Maximize2 size={20} color="#FFFFFF" />
                </Pressable>
              ) : (
                <View style={{ width: 20 }} />
              )}
            </View>
          </View>
        </SafeAreaView>
      )}

      <FileActionSheet item={sheetOpen ? item : null} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  backFallback: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 20 },
  videoPress: { flex: 1 },
  video: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: {
    ...Typography.bodySemibold,
    color: '#FFFFFF',
    flex: 1,
  },
  centerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 44,
  },
  playCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomArea: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  seekHitArea: {
    paddingVertical: 10,
  },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    position: 'relative',
  },
  seekFill: {
    height: 4,
    borderRadius: 2,
  },
  seekThumb: {
    position: 'absolute',
    top: -5,
    marginLeft: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  bottomButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  speedPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  speedText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
