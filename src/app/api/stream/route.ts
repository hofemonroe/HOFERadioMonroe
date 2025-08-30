
import { storage } from '@/lib/firebase';
import { ref, getBlob } from 'firebase/storage';
import { NextRequest, NextResponse } from 'next/server';

// Opt out of caching
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const songPath = req.nextUrl.searchParams.get('songPath');

  if (!songPath) {
    return new Response('Missing songPath parameter', { status: 400 });
  }

  try {
    const decodedPath = decodeURIComponent(songPath);
    const songRef = ref(storage, decodedPath);
    
    // Fetch the song as a Blob (binary data)
    const audioBlob = await getBlob(songRef);

    // Return the Blob data directly to the client.
    // The browser's <audio> tag can handle this stream.
    const response = new Response(audioBlob.stream());

    // Set essential headers for audio streaming and CORS
    response.headers.set('Content-Type', audioBlob.type || 'audio/mpeg');
    response.headers.set('Cache-Control', 'no-cache, no-store');
    response.headers.set('Access-Control-Allow-Origin', '*');

    return response;
    
  } catch (error) {
    console.error(`[Stream API] Failed to stream song from path ${songPath}:`, error);
    let status = 500;
    let message = 'Error streaming song file.';
    
    if (error && typeof error === 'object' && 'code' in error) {
        if (error.code === 'storage/object-not-found') {
            status = 404;
            message = 'Song not found in storage.';
        }
    }

    return new Response(message, { status });
  }
}
