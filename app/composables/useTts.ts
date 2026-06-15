import { ref } from 'vue';

export type TtsStatus = 'idle' | 'splitting' | 'processing' | 'merging' | 'success' | 'error';

export interface UseTtsOptions {
  provider?: string;
  model?: string;
  voice?: string;
  speed?: number;
  chunkSizeLimit?: number; // 텍스트 분할 기준 글자 수
}

export function useTts() {
  const status = ref<TtsStatus>('idle');
  const progress = ref(0);
  const currentChunkIndex = ref(0);
  const totalChunks = ref(0);
  const mergedAudioUrl = ref<string | null>(null);
  const error = ref<string | null>(null);

  // 텍스트를 적당한 크기의 문장 단위로 분할하는 함수
  function splitText(text: string, maxLength: number = 1000): string[] {
    const chunks: string[] = [];
    let currentChunk = '';

    // 마침표, 물음표, 느낌표, 개행 문자 등을 기준으로 분리
    const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > maxLength) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }

        if (sentence.length > maxLength) {
          // 한 문장 자체가 설정한 최대 길이보다 긴 경우, 강제로 글자 수 기준 분할
          let temp = sentence;
          while (temp.length > maxLength) {
            chunks.push(temp.slice(0, maxLength));
            temp = temp.slice(maxLength);
          }
          currentChunk = temp;
        } else {
          currentChunk = sentence;
        }
      } else {
        currentChunk += sentence;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  // AudioBuffer 리스트를 WAV Blob으로 변환 및 병합하는 헬퍼 함수
  function mergeAudioBuffersToWav(buffers: AudioBuffer[], audioContext: AudioContext): Blob {
    if (buffers.length === 0) {
      throw new Error('병합할 오디오 데이터가 없습니다.');
    }

    const numOfChan = buffers[0].numberOfChannels;
    const sampleRate = buffers[0].sampleRate;
    const bitDepth = 16;
    
    // 전체 샘플 길이 계산
    let totalLength = 0;
    for (const buffer of buffers) {
      totalLength += buffer.length;
    }

    // 새로운 오디오 버퍼 생성
    const mergedBuffer = audioContext.createBuffer(numOfChan, totalLength, sampleRate);

    // 각 채널별로 데이터를 순차 복사
    for (let channel = 0; channel < numOfChan; channel++) {
      let offset = 0;
      for (const buffer of buffers) {
        const channelData = buffer.getChannelData(channel);
        mergedBuffer.copyToChannel(channelData, channel, offset);
        offset += buffer.length;
      }
    }

    // WAV 인코더
    let result: Float32Array;
    if (numOfChan === 2) {
      result = interleave(mergedBuffer.getChannelData(0), mergedBuffer.getChannelData(1));
    } else {
      result = mergedBuffer.getChannelData(0);
    }

    const bufferLength = result.length * 2;
    const wavBuffer = new ArrayBuffer(44 + bufferLength);
    const view = new DataView(wavBuffer);

    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + bufferLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM Format (1)
    view.setUint16(22, numOfChan, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numOfChan * (bitDepth / 8), true);
    view.setUint16(32, numOfChan * (bitDepth / 8), true);
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, bufferLength, true);

    floatTo16BitPCM(view, 44, result);

    return new Blob([wavBuffer], { type: 'audio/wav' });
  }

  function interleave(inputL: Float32Array, inputR: Float32Array): Float32Array {
    const length = inputL.length + inputR.length;
    const result = new Float32Array(length);
    let index = 0;
    let inputIndex = 0;
    while (index < length) {
      result[index++] = inputL[inputIndex];
      result[index++] = inputR[inputIndex];
      inputIndex++;
    }
    return result;
  }

  function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
    for (let i = 0; i < input.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, input[i]));
      output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
  }

  function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  // 기존 상태를 초기화하는 함수
  function reset() {
    status.value = 'idle';
    progress.value = 0;
    currentChunkIndex.value = 0;
    totalChunks.value = 0;
    if (mergedAudioUrl.value) {
      URL.revokeObjectURL(mergedAudioUrl.value);
      mergedAudioUrl.value = null;
    }
    error.value = null;
  }

  // 메인 TTS 변환 호출 함수
  async function generateTts(text: string, options?: UseTtsOptions) {
    if (!process.client) return; // 브라우저가 아니면 실행 종료
    
    if (!text || !text.trim()) {
      error.value = '변환할 텍스트를 입력해 주세요.';
      status.value = 'error';
      return;
    }

    reset();
    status.value = 'splitting';

    // 1. 텍스트 분할 수행
    const limit = options?.chunkSizeLimit || 1000;
    const textChunks = splitText(text, limit);
    totalChunks.value = textChunks.length;

    if (textChunks.length === 0) {
      error.value = '텍스트 분할에 실패했습니다.';
      status.value = 'error';
      return;
    }

    status.value = 'processing';
    const audioBuffers: AudioBuffer[] = [];
    
    // Web Audio API Context 초기화
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      error.value = '이 브라우저는 Web Audio API를 지원하지 않습니다.';
      status.value = 'error';
      return;
    }
    const audioContext = new AudioContextClass();

    try {
      // 2. 각 청크를 순차적으로 변환 요청
      for (let i = 0; i < textChunks.length; i++) {
        currentChunkIndex.value = i + 1;
        progress.value = Math.round((i / textChunks.length) * 80); // API 변환 단계를 전체의 80%로 할당

        const chunk = textChunks[i];
        
        // POST 요청으로 음성 생성
        const responseBlob = await $fetch<Blob>('/api/tts', {
          method: 'POST',
          body: {
            text: chunk,
            options: {
              provider: options?.provider,
              model: options?.model,
              voice: options?.voice,
              speed: options?.speed,
            },
          },
          responseType: 'blob',
        });

        // Blob을 ArrayBuffer로 변경
        const arrayBuffer = await responseBlob.arrayBuffer();
        
        // 브라우저 AudioContext에서 오디오 해독 (decodeAudioData)
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        audioBuffers.push(audioBuffer);
      }

      progress.value = 85;

      // 3. 오디오 병합 수행
      status.value = 'merging';
      const mergedWavBlob = mergeAudioBuffersToWav(audioBuffers, audioContext);
      
      progress.value = 100;
      mergedAudioUrl.value = URL.createObjectURL(mergedWavBlob);
      status.value = 'success';
    } catch (err: any) {
      console.error('TTS 변환 처리 에러:', err);
      error.value = err.message || 'TTS 처리 도중 오류가 발생했습니다.';
      status.value = 'error';
    } finally {
      // 리소스 해제
      await audioContext.close();
    }
  }

  return {
    status,
    progress,
    currentChunkIndex,
    totalChunks,
    mergedAudioUrl,
    error,
    generateTts,
    reset,
  };
}
