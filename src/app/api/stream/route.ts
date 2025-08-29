
import { storage } from '@/lib/firebase';
import { ref, getBlob } from 'firebase/storage';
import { NextRequest } from 'next/server';

// Opt out of caching
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const songPath = req.nextUrl.searchParams.get('songPath');

  if (!songPath) {
    return new Response('Missing songPath parameter', { status: 400 });
  }

  try {
    const songRef = ref(storage, decodeURIComponent(songPath));
    // Fetch the song as a Blob (binary data)
    const audioBlob = await getBlob(songRef);

    // Return the Blob data directly to the client.
    // The browser's <audio> tag can handle this stream.
    return new Response(audioBlob.stream(), {
      headers: {
        'Content-Type': audioBlob.type || 'audio/mpeg',
        'Cache-Control': 'no-cache, no-store',
      },
    });
  } catch (error) {
    console.error(`[Stream API] Failed to stream song from path ${songPath}:`, error);
    return new Response('Error streaming song file.', { status: 500 });
  }
}
