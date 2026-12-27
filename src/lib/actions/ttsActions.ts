'use server';

import { ttsFlow } from '@/ai/flows/tts-flow';

type SynthesizeResponse = {
  success: boolean;
  error?: string;
  mediaDataUri?: string;
};

/**
 * Synthesizes speech using Gemini TTS and returns a base64 audio data URI directly to the client.
 * NOTE: All Firestore (`audioTours`) and Storage persistence MUST run on the authenticated client
 * because Firebase App Hosting server actions do not have Firestore/Storage IAM write permissions
 * (which previously caused `7 PERMISSION_DENIED` errors).
 */
export async function synthesizeAudioBase64Action(params: {
  text: string;
  voice: string;
}): Promise<SynthesizeResponse> {
  const { text, voice } = params;

  if (!text?.trim() || !voice?.trim()) {
    return { success: false, error: 'Script text and voice persona are required.' };
  }

  try {
    const ttsResult = await ttsFlow({ text: text.trim(), voice: voice.trim() });
    if (!ttsResult || !ttsResult.media) {
      return {
        success: false,
        error: 'The AI voice engine returned empty media. Try shortening the script.',
      };
    }

    return {
      success: true,
      mediaDataUri: ttsResult.media,
    };
  } catch (error: any) {
    console.error('[Audio Hub] TTS synthesis error:', error);
    return {
      success: false,
      error: error?.message || 'Failed to synthesize voice audio.',
    };
  }
}
