
import { getScheduler } from '@/services/song-scheduler';
import { storage } from '@/lib/firebase';
import { getStream } from 'firebase/storage';
import { ref } from 'firebase/storage';
import { NextRequest } from 'next/server';

// Opt out of caching
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const stationId = req.nextUrl.searchParams.get('stationId');

  if (!stationId) {
    return new Response('Missing stationId parameter', { status: 400 });
  }

  const scheduler = getScheduler(stationId);
  if (!scheduler) {
    return new Response(`Scheduler for station "${stationId}" not found.`, { status: 404 });
  }

  const currentState = scheduler.getCurrentState();
  if (!currentState?.currentSong?.songPath) {
    return new Response('Station is offline or no song is currently playing.', { status: 404 });
  }

  try {
    const songRef = ref(storage, currentState.currentSong.songPath);
    const stream = await getStream(songRef);

    // Return the stream directly to the client
    return new Response(stream, {
      headers: {
        // This is a guess, but a safe one for most audio formats.
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-cache, no-store',
      },
    });
  } catch (error) {
    console.error(`[Stream API] Failed to stream song for station ${stationId}:`, error);
    return new Response('Error streaming song file.', { status: 500 });
  }
}
