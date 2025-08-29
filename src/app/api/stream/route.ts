
import { getScheduler } from '@/services/song-scheduler';
import { storage } from '@/lib/firebase';
import { ref, getBlob } from 'firebase/storage';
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
    // Fetch the song as a Blob (binary data)
    const audioBlob = await getBlob(songRef);

    // Return the Blob data directly to the client.
    // The browser's <audio> tag can handle this stream.
    return new Response(audioBlob, {
      headers: {
        'Content-Type': audioBlob.type || 'audio/mpeg',
        'Cache-Control': 'no-cache, no-store',
      },
    });
  } catch (error) {
    console.error(`[Stream API] Failed to stream song for station ${stationId}:`, error);
    return new Response('Error streaming song file.', { status: 500 });
  }
}
