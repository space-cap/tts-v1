<template>
  <div class="glass-card player-card">
    <div class="player-header">
      <span class="step-badge">SUCCESS</span>
      <h2 class="section-title">오디오 생성 완료</h2>
    </div>

    <!-- 오디오 엘리먼트 (화면엔 숨김) -->
    <audio
      ref="audioRef"
      :src="audioUrl"
      @timeupdate="onTimeUpdate"
      @loadedmetadata="onLoadedMetadata"
      @ended="onEnded"
    ></audio>

    <div class="player-body">
      <!-- 시각적 웨이브폼 애니메이션 -->
      <div class="waveform-container" :class="{ playing: isPlaying }">
        <span v-for="i in 18" :key="i" class="wave-bar" :style="getWaveStyle(i)"></span>
      </div>

      <!-- 타임 인디케이터 & 슬라이더 -->
      <div class="time-control">
        <span class="time-label">{{ formatTime(currentTime) }}</span>
        
        <div class="slider-container">
          <input
            type="range"
            min="0"
            :max="duration"
            step="0.1"
            :value="currentTime"
            @input="onSliderInput"
            class="seek-slider"
          />
        </div>
        
        <span class="time-label">{{ formatTime(duration) }}</span>
      </div>

      <!-- 제어부 버튼들 -->
      <div class="controls-container">
        <!-- 재생/일시정지 버튼 -->
        <button @click="togglePlay" class="play-btn" aria-label="재생/일시정지">
          <span v-if="!isPlaying" class="play-icon">▶</span>
          <span v-else class="pause-icon">❚❚</span>
        </button>

        <!-- 다운로드 버튼 -->
        <a :href="audioUrl" download="tts-generated-audio.wav" class="download-btn">
          <span class="download-icon">⬇</span>
          다운로드 (WAV)
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue';

const props = defineProps<{
  audioUrl: string;
}>();

const audioRef = ref<HTMLAudioElement | null>(null);
const isPlaying = ref(false);
const currentTime = ref(0);
const duration = ref(0);

// 오디오 URL이 변경되면 기존 상태 리셋
watch(() => props.audioUrl, () => {
  isPlaying.value = false;
  currentTime.value = 0;
  duration.value = 0;
});

function togglePlay() {
  if (!audioRef.value) return;

  if (isPlaying.value) {
    audioRef.value.pause();
    isPlaying.value = false;
  } else {
    audioRef.value.play().then(() => {
      isPlaying.value = true;
    }).catch(err => {
      console.error('재생 실패:', err);
    });
  }
}

function onTimeUpdate() {
  if (!audioRef.value) return;
  currentTime.value = audioRef.value.currentTime;
}

function onLoadedMetadata() {
  if (!audioRef.value) return;
  duration.value = audioRef.value.duration;
}

function onEnded() {
  isPlaying.value = false;
  currentTime.value = 0;
}

function onSliderInput(e: Event) {
  const target = e.target as HTMLInputElement;
  const val = parseFloat(target.value);
  if (!audioRef.value) return;
  audioRef.value.currentTime = val;
  currentTime.value = val;
}

function formatTime(secs: number): string {
  if (isNaN(secs)) return '00:00';
  const minutes = Math.floor(secs / 60);
  const seconds = Math.floor(secs % 60);
  const formattedMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const formattedSeconds = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${formattedMinutes}:${formattedSeconds}`;
}

// 가상의 웨이브 바 애니메이션 스타일
function getWaveStyle(index: number): Record<string, string> {
  // 인덱스별로 지연시간과 높이 한계치를 다르게 해 생동감을 줍니다.
  const baseDelay = (index * 0.05).toFixed(2);
  const minHeight = Math.floor(Math.sin(index) * 20 + 25);
  return {
    animationDelay: `${baseDelay}s`,
    height: `${minHeight}px`,
  };
}

onBeforeUnmount(() => {
  if (audioRef.value) {
    audioRef.value.pause();
  }
});
</script>

<style scoped>
.player-card {
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.player-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.step-badge {
  background: var(--color-emerald);
  color: var(--text-primary);
  font-family: var(--font-title);
  font-weight: 700;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 6px;
  letter-spacing: 0.05em;
}

.section-title {
  font-family: var(--font-title);
  font-size: 20px;
  font-weight: 700;
}

.player-body {
  display: flex;
  flex-direction: column;
  gap: 24px;
  align-items: center;
}

/* 시각화 웨이브 바 */
.waveform-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 80px;
  width: 100%;
  max-width: 400px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 16px;
  padding: 10px;
  border: 1px solid var(--border-color);
}

.wave-bar {
  width: 6px;
  background: var(--accent-gradient);
  border-radius: 3px;
  height: 15px;
  transition: height 0.2s ease;
}

.waveform-container.playing .wave-bar {
  animation: bounce 1.2s infinite ease-in-out alternate;
}

@keyframes bounce {
  0% {
    transform: scaleY(0.3);
  }
  100% {
    transform: scaleY(1.4);
  }
}

/* 시간 컨트롤 슬라이더 */
.time-control {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.time-label {
  font-family: var(--font-title);
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  min-width: 45px;
}

.slider-container {
  flex-grow: 1;
  display: flex;
  align-items: center;
}

.seek-slider {
  width: 100%;
  appearance: none;
  background: rgba(255, 255, 255, 0.1);
  height: 6px;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
  transition: background 0.3s;
}

.seek-slider:hover {
  background: rgba(255, 255, 255, 0.2);
}

.seek-slider::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--color-cyan);
  box-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
  cursor: pointer;
  transition: transform 0.2s;
}

.seek-slider::-webkit-slider-thumb:hover {
  transform: scale(1.25);
}

/* 제어 컨트롤러 */
.controls-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  width: 100%;
}

.play-btn {
  background: var(--accent-gradient);
  border: none;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  color: #fff;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 6px 20px rgba(139, 92, 246, 0.3);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  outline: none;
}

.play-btn:hover {
  transform: scale(1.08);
  box-shadow: 0 8px 25px rgba(6, 182, 212, 0.45);
}

.play-btn:active {
  transform: scale(0.95);
}

.play-icon {
  margin-left: 4px; /* 재생 삼각 마크 중앙 보정 */
}

.download-btn {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  text-decoration: none;
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
}

.download-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}

.download-icon {
  font-size: 16px;
  color: var(--color-cyan);
}
</style>
