import { Buffer } from 'buffer';
import type { TtsProvider, TtsOptions } from './types';

// OpenAI TTS Provider 구현체
export class OpenAiTtsProvider implements TtsProvider {
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      throw new Error('OpenAI API Key가 설정되지 않았습니다. .env 파일을 확인해 주세요.');
    }

    const model = options?.model || process.env.OPENAI_TTS_MODEL || 'tts-1';
    const voice = options?.voice || process.env.OPENAI_TTS_VOICE || 'alloy';
    const responseFormat = options?.responseFormat || 'mp3';
    const speed = options?.speed;

    try {
      const response = await $fetch<ArrayBuffer>('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: {
          model,
          input: text,
          voice,
          response_format: responseFormat,
          ...(speed ? { speed } : {}),
        },
        responseType: 'arrayBuffer',
      });

      return Buffer.from(response);
    } catch (error: any) {
      console.error('OpenAI TTS API 호출 중 에러 발생:', error);
      throw new Error(`OpenAI TTS 변환 실패: ${error.message || error}`);
    }
  }
}

// 개발 및 테스트용 Mock TTS Provider 구현체 (1초 무음 WAV 생성)
export class MockTtsProvider implements TtsProvider {
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    // 텍스트 길이에 따라 아주 약간의 딜레이를 주어 실제 변환되는 느낌을 모방합니다.
    const delayMs = Math.min(2000, Math.max(300, text.length * 10));
    await new Promise((resolve) => setTimeout(resolve, delayMs));

    // 1초 무음 WAV 오디오 파일 버퍼 생성
    const sampleRate = 8000;
    const durationSeconds = 1.0;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataSize = durationSeconds * byteRate;
    const chunkSize = 36 + dataSize;

    const buffer = Buffer.alloc(44 + dataSize);

    // RIFF 헤더
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(chunkSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20); // AudioFormat: PCM
    buffer.writeUInt16LE(numChannels, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(byteRate, 28);
    buffer.writeUInt16LE(blockAlign, 32);
    buffer.writeUInt16LE(bitsPerSample, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    // PCM 데이터 영역은 buffer.alloc에 의해 이미 0(무음)으로 채워져 있습니다.
    return buffer;
  }
}

// 구글 무료 번역 TTS API 기반 프로바이더 구현체
export class GoogleTtsProvider implements TtsProvider {
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    // 구글 무료 번역 TTS의 단일 쿼리 글자 수 리밋은 약 150자입니다.
    const maxLen = 150;
    
    // 마침표, 개행 등을 기준으로 분할하여 다량의 텍스트도 변환 가능하도록 처리합니다.
    const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > maxLen) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = sentence;
      } else {
        currentChunk += sentence;
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    const buffers: Buffer[] = [];

    for (const chunk of chunks) {
      // 한국어(ko) 번역기 음성 API 사용
      const lang = 'ko';
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      
      try {
        const response = await $fetch<ArrayBuffer>(url, {
          responseType: 'arrayBuffer',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          }
        });
        buffers.push(Buffer.from(response));
      } catch (error: any) {
        console.error('Google 무료 TTS API 호출 에러:', error);
        throw new Error(`Google 무료 TTS 변환 실패: ${error.message || error}`);
      }
    }

    return Buffer.concat(buffers);
  }
}

// ElevenLabs TTS Provider 구현체
export class ElevenLabsTtsProvider implements TtsProvider {
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey || apiKey === 'your_elevenlabs_api_key_here') {
      throw new Error('ElevenLabs API Key가 설정되지 않았습니다. .env 파일을 확인해 주세요.');
    }

    // voice ID 우선순위: options.voice -> process.env.ELEVENLABS_VOICE_ID -> 기본값(Adam)
    const voiceId = options?.voice || process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgqj9YJGCwiM';
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

    try {
      const response = await $fetch<ArrayBuffer>(url, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          accept: 'audio/mpeg',
        },
        body: {
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        },
        responseType: 'arrayBuffer',
      });

      return Buffer.from(response);
    } catch (error: any) {
      console.error('ElevenLabs TTS API 호출 중 에러 발생:', error);
      throw new Error(`ElevenLabs TTS 변환 실패: ${error.message || error}`);
    }
  }
}

// 프로바이더 팩토리 함수
export function getTtsProvider(provider?: string): TtsProvider {
  const providerType = (provider || process.env.TTS_PROVIDER || 'mock').toLowerCase();

  switch (providerType) {
    case 'openai':
      return new OpenAiTtsProvider();
    case 'google':
      return new GoogleTtsProvider();
    case 'elevenlabs':
      return new ElevenLabsTtsProvider();
    case 'mock':
    default:
      return new MockTtsProvider();
  }
}
