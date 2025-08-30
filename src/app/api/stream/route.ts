
import { storage } from '@/lib/firebase';
import { ref, getStream } from 'firebase/storage';
import { NextRequest } from 'next/server';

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
    
    // Get a readable stream for the file. This is more efficient for streaming.
    const audioStream = getStream(songRef);

    // Return the stream data directly to the client.
    const response = new Response(audioStream as any, {
        headers: {
            // Set essential headers for audio streaming and CORS
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'no-cache, no-store',
            'Access-Control-Allow-Origin': '*',
        },
    });

    return response;
    
  } catch (error) {
    console.error(`[Stream API] Failed to stream song from path ${songPath}:`, error);
    let status = 500;
    let message = 'Error streaming song file.';
    
    // Check for specific Firebase Storage error codes
    if (error && typeof error === 'object' && 'code' in error) {
        if (error.code === 'storage/object-not-found') {
            status = 404;
            message = 'Song not found in storage.';
        }
    }

    return new Response(message, { status });
  }
}
