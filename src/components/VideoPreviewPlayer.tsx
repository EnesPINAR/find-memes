import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { WebView } from 'react-native-webview';
import { Play } from 'lucide-react-native';
import { CARTOON_COLORS, CARTOON_FONTS } from './cartoon/CartoonUI';

interface VideoPreviewPlayerProps {
  uri: string;
  height?: number;
  paused?: boolean;
}

export function extractYouTubeVideoId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return match ? match[1] : null;
}

const YouTubePreview: React.FC<{
  videoId: string;
  height: number;
  paused?: boolean;
}> = ({ videoId, height, paused = false }) => {
  const [activated, setActivated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const webViewRef = useRef<any>(null);
  const webIframeRef = useRef<any>(null);

  const webViewSource = useMemo(
    () => ({
      html: `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; background: #000000; overflow: hidden; }
      iframe { width: 100%; height: 100%; border: 0; display: block; }
    </style>
  </head>
  <body>
    <iframe
      id="yt-player"
      src="https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&controls=1&fs=1&enablejsapi=1&origin=https://api.aypsikoloji.tr"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
      allowfullscreen
    ></iframe>
  </body>
</html>`,
      baseUrl: 'https://api.aypsikoloji.tr',
    }),
    [videoId]
  );

  useEffect(() => {
    setActivated(false);
    setIsLoading(true);
    setHasError(false);
  }, [videoId]);

  useEffect(() => {
    if (!paused) return;
    if (Platform.OS === 'web') {
      try {
        webIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }),
          '*'
        );
      } catch {
        // Ignore cross-origin postMessage errors
      }
      return;
    }
    if (activated) {
      webViewRef.current?.injectJavaScript(`
        (function(){
          var f = document.getElementById('yt-player');
          if (f && f.contentWindow) {
            f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }), '*');
          }
        })(); true;
      `);
    }
  }, [paused, activated]);

  if (Platform.OS === 'web') {
    return React.createElement('iframe', {
      ref: webIframeRef,
      src: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&playsinline=1&rel=0`,
      style: {
        width: '100%',
        height,
        border: 0,
        backgroundColor: '#000',
      },
      referrerPolicy: 'strict-origin-when-cross-origin',
      allow:
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
      allowFullScreen: true,
    });
  }

  return (
    <View style={[styles.container, { height }]}>
      {hasError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>Video uygulama içinde açılamadı.</Text>
          <Pressable
            onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${videoId}`)}
            style={styles.youtubeOpenBtn}
          >
            <Text style={styles.youtubeOpenBtnText}>YouTube’da Aç</Text>
          </Pressable>
        </View>
      ) : activated ? (
        <>
          <WebView
            ref={webViewRef}
            source={webViewSource}
            containerStyle={{ width: '100%', height }}
            style={{ flex: 1, width: '100%', height, backgroundColor: '#000000', opacity: 0.99 }}
            originWhitelist={['*']}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            thirdPartyCookiesEnabled={true}
            sharedCookiesEnabled={true}
            setSupportMultipleWindows={false}
            mixedContentMode="always"
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
            allowsFullscreenVideo={true}
            scrollEnabled={false}
            nestedScrollEnabled={false}
            onLoadEnd={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
          />
          {isLoading && (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color={CARTOON_COLORS.yellow} />
            </View>
          )}
        </>
      ) : (
        <>
          <Image
            source={{ uri: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` }}
            style={styles.video}
            resizeMode="cover"
          />
          <Pressable
            onPress={() => {
              setIsLoading(true);
              setActivated(true);
            }}
            style={styles.playOverlay}
            accessibilityLabel="YouTube videosunu oynat"
          >
            <View style={styles.playCircle}>
              <Play
                size={28}
                color="#000000"
                fill={CARTOON_COLORS.yellow}
                strokeWidth={2.5}
              />
            </View>
          </Pressable>
        </>
      )}
    </View>
  );
};

const NativeVideoPreview: React.FC<VideoPreviewPlayerProps> = ({
  uri,
  height = 220,
  paused = false,
}) => {
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const savedTimeRef = useRef<number>(0);
  const prevPausedRef = useRef<boolean>(paused);

  useEffect(() => {
    savedTimeRef.current = 0;
  }, [uri]);

  const isLocalFile = !/^https?:\/\//i.test(uri);
  const friendlyFallbackError = isLocalFile
    ? 'Video önizlemesi bu cihazda açılamadı, ancak videoyu sorunsuz yükleyebilirsin.'
    : 'Video oynatılamadı. Lütfen tekrar dene.';

  const videoSource = useMemo(() => {
    if (/^https?:\/\//i.test(uri)) {
      return {
        uri,
        headers: {
          'bypass-tunnel-reminder': 'true',
        },
      };
    }
    return uri;
  }, [uri]);

  const player = useVideoPlayer(videoSource, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    const playSub = player.addListener('playingChange', (event) => {
      if (pausedRef.current && event.isPlaying) {
        try {
          player.pause();
        } catch {
          // Ignore pause errors before player is ready
        }
        setIsPlaying(false);
        return;
      }
      setIsPlaying(event.isPlaying);
      if (event.isPlaying) {
        setHasStarted(true);
      } else {
        try {
          const t = player.currentTime;
          if (typeof t === 'number' && Number.isFinite(t) && t > 0.5) {
            savedTimeRef.current = t;
          }
        } catch {
          // Ignore currentTime read errors
        }
      }
    });
    const statusSub = player.addListener('statusChange', (event) => {
      setIsBuffering(event.status === 'loading');
      if (event.status === 'error') {
        setErrorMsg(friendlyFallbackError);
        setIsPlaying(false);
      } else if (event.status === 'readyToPlay') {
        setErrorMsg(null);
        try {
          if (savedTimeRef.current > 0.5 && (player.currentTime ?? 0) < 0.5) {
            player.seekBy(savedTimeRef.current - (player.currentTime ?? 0));
          }
        } catch {
          // Ignore seek errors before player is ready
        }
      }
    });
    return () => {
      playSub.remove();
      statusSub.remove();
    };
  }, [player, friendlyFallbackError]);

  useEffect(() => {
    if (paused) {
      try {
        const t = player.currentTime;
        if (typeof t === 'number' && Number.isFinite(t) && t > 0.5) {
          savedTimeRef.current = t;
        }
      } catch {
        // Ignore currentTime read errors
      }
      try {
        player.pause();
      } catch {
        // Ignore pause errors before player is ready
      }
      setIsPlaying(false);
    } else if (prevPausedRef.current) {
      try {
        if (savedTimeRef.current > 0.5 && (player.currentTime ?? 0) < 0.5) {
          player.seekBy(savedTimeRef.current - (player.currentTime ?? 0));
        }
      } catch {
        // Ignore seek errors before player is ready
      }
    }
    prevPausedRef.current = paused;
  }, [paused, player]);

  useEffect(() => {
    return () => {
      try {
        player.pause();
      } catch {
        // Ignore pause errors during unmount
      }
    };
  }, [player]);

  const handlePlayPress = () => {
    if (pausedRef.current) return;
    try {
      setErrorMsg(null);
      setHasStarted(true);
      if (savedTimeRef.current > 0.5 && (player.currentTime ?? 0) < 0.5) {
        player.seekBy(savedTimeRef.current - (player.currentTime ?? 0));
      }
      player.play();
      setIsPlaying(true);
    } catch {
      setErrorMsg(friendlyFallbackError);
    }
  };

  const handleRetryPress = () => {
    setErrorMsg(null);
    setHasStarted(true);
    setIsBuffering(true);
    try {
      player.replace(videoSource);
      player.play();
      setIsPlaying(true);
    } catch {
      setIsBuffering(false);
      setErrorMsg(friendlyFallbackError);
    }
  };

  return (
    <View style={[styles.container, { height }]}>
      <VideoView
        style={styles.video}
        player={player}
        surfaceType={Platform.OS === 'android' ? 'surfaceView' : 'textureView'}
        nativeControls
        contentFit="contain"
      />
      {errorMsg ? (
        <View style={[styles.loadingOverlay, { backgroundColor: 'rgba(15,23,42,0.92)' }]}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <Pressable onPress={handleRetryPress} style={[styles.youtubeOpenBtn, { marginTop: 10 }]}>
            <Text style={styles.youtubeOpenBtnText}>Tekrar Dene</Text>
          </Pressable>
        </View>
      ) : !hasStarted ? (
        <Pressable
          onPress={handlePlayPress}
          style={styles.playOverlay}
          accessibilityLabel="Videoyu oynat"
        >
          <View style={styles.playCircle}>
            <Play
              size={28}
              color="#000000"
              fill={CARTOON_COLORS.yellow}
              strokeWidth={2.5}
            />
          </View>
        </Pressable>
      ) : isPlaying && isBuffering ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color={CARTOON_COLORS.yellow} />
        </View>
      ) : null}
    </View>
  );
};

const WebVideoPreview: React.FC<VideoPreviewPlayerProps> = ({
  uri,
  height = 220,
  paused = false,
}) => {
  const videoRef = useRef<any>(null);

  useEffect(() => {
    if (paused && videoRef.current && typeof videoRef.current.pause === 'function') {
      try {
        videoRef.current.pause();
      } catch {
        // Ignore web video pause errors
      }
    }
  }, [paused]);

  useEffect(() => {
    const videoEl = videoRef.current;
    return () => {
      if (videoEl && typeof videoEl.pause === 'function') {
        try {
          videoEl.pause();
        } catch {
          // Ignore web video pause errors during unmount
        }
      }
    };
  }, []);

  return React.createElement('video', {
    ref: videoRef,
    src: uri,
    style: {
      width: '100%',
      height,
      objectFit: 'cover',
      backgroundColor: '#000',
    },
    controls: true,
    loop: true,
    playsInline: true,
  });
};

export const VideoPreviewPlayer: React.FC<VideoPreviewPlayerProps> = ({
  uri,
  height = 220,
  paused = false,
}) => {
  const youtubeId = extractYouTubeVideoId(uri);
  if (youtubeId) {
    return (
      <YouTubePreview
        key={youtubeId}
        videoId={youtubeId}
        height={height}
        paused={paused}
      />
    );
  }

  if (Platform.OS === 'web') {
    return <WebVideoPreview key={uri} uri={uri} height={height} paused={paused} />;
  }

  return <NativeVideoPreview key={uri} uri={uri} height={height} paused={paused} />;
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000000',
    position: 'relative',
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    elevation: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 8,
    elevation: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  errorBox: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  errorText: {
    ...CARTOON_FONTS.bold,
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'center',
  },
  youtubeOpenBtn: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  youtubeOpenBtnText: {
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
    fontSize: 13,
  },
  playCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 3,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 4,
  },
});
