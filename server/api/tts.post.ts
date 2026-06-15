import { getTtsProvider } from '../utils/tts-providers';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  
  if (!body || !body.text) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '텍스트가 입력되지 않았습니다. 변환할 text 필드가 필요합니다.',
    });
  }

  const { text, options } = body;
  
  try {
    const provider = getTtsProvider(options?.provider);
    const audioBuffer = await provider.synthesize(text, options);
    
    // 환경 설정에 따른 컨텐츠 타입 설정
    const providerType = (options?.provider || process.env.TTS_PROVIDER || 'mock').toLowerCase();
    let contentType = 'audio/mpeg'; // 기본값 (mp3)
    
    if (providerType === 'mock') {
      contentType = 'audio/wav';
    } else if (options?.responseFormat) {
      if (options.responseFormat === 'wav') contentType = 'audio/wav';
      else if (options.responseFormat === 'aac') contentType = 'audio/aac';
      else if (options.responseFormat === 'flac') contentType = 'audio/flac';
    }

    setHeaders(event, {
      'Content-Type': contentType,
      'Content-Length': audioBuffer.length.toString(),
      'Cache-Control': 'no-cache',
    });

    return audioBuffer;
  } catch (error: any) {
    console.error('API [tts.post.ts] 에러:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error',
      message: error.message || 'TTS 변환 처리 중 오류가 발생했습니다.',
    });
  }
});
