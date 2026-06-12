<template>
  <div class="dashboard-wrapper">
    <!-- 상단 헤더 -->
    <header class="app-header">
      <div class="logo-area">
        <span class="pulsing-glow logo-indicator"></span>
        <h1 class="logo-title">Space <span class="gradient-text">TTS</span></h1>
      </div>
      <p class="app-subtitle">10분 이상의 긴 텍스트도 고품질 음성으로 완벽하게 변환해주는 프리미엄 오디오 스튜디오</p>
    </header>

    <!-- 메인 콘텐츠 영역 -->
    <main class="dashboard-main">
      <Transition name="fade-slide" mode="out-in">
        <!-- 1. 입력 화면 (idle 상태일 때) -->
        <TtsInput
          v-if="status === 'idle'"
          :status="status"
          @submit="handleConvert"
        />

        <!-- 2. 진행 상태 화면 (변환 중일 때) -->
        <TtsProgress
          v-else-if="isConverting"
          :status="status"
          :progress="progress"
          :currentChunkIndex="currentChunkIndex"
          :totalChunks="totalChunks"
        />

        <!-- 3. 결과 성공 화면 (성공했을 때) -->
        <div v-else-if="status === 'success' && mergedAudioUrl" class="result-container">
          <TtsPlayer :audioUrl="mergedAudioUrl" />
          <button @click="resetAll" class="back-btn">
            새로운 텍스트 변환하기 🔄
          </button>
        </div>

        <!-- 4. 에러 발생 화면 -->
        <div v-else-if="status === 'error'" class="glass-card error-card">
          <div class="error-header">
            <span class="error-badge">ERROR</span>
            <h2 class="error-title">변환 중 오류가 발생했습니다</h2>
          </div>
          <div class="error-body">
            <p class="error-msg">{{ error || '알 수 없는 오류가 발생했습니다.' }}</p>
            <button @click="resetAll" class="back-btn error-back">
              돌아가기
            </button>
          </div>
        </div>
      </Transition>
    </main>

    <!-- 하단 푸터 -->
    <footer class="app-footer">
      <p>© 2026 Space Cap TTS. Designed for high-fidelity audio conversion.</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useTts } from '../composables/useTts';

// Nuxt 4 규격에 따른 SEO Meta 정보 설정
useSeoMeta({
  title: 'Space TTS - 긴 텍스트 고품질 음성 변환기',
  description: '10분 이상의 긴 텍스트를 끊김 없이 고품질 음성으로 변환하고 브라우저에서 편리하게 오디오 파일(WAV)로 다운로드하세요.',
  ogTitle: 'Space TTS - 긴 텍스트 고품질 음성 변환기',
  ogDescription: '10분 이상의 긴 텍스트를 끊김 없이 고품질 음성으로 변환하고 브라우저에서 편리하게 오디오 파일(WAV)로 다운로드하세요.',
});

const {
  status,
  progress,
  currentChunkIndex,
  totalChunks,
  mergedAudioUrl,
  error,
  generateTts,
  reset,
} = useTts();

const isConverting = computed(() => {
  return ['splitting', 'processing', 'merging'].includes(status.value);
});

function handleConvert(payload: { text: string; options: any }) {
  generateTts(payload.text, payload.options);
}

function resetAll() {
  reset();
}
</script>

<style scoped>
.dashboard-wrapper {
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
  padding: 60px 20px;
  display: flex;
  flex-direction: column;
  gap: 40px;
  flex-grow: 1;
}

/* 헤더 스타일 */
.app-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.logo-area {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.logo-indicator {
  width: 12px;
  height: 12px;
  background: var(--color-cyan);
  border-radius: 50%;
}

.logo-title {
  font-family: var(--font-title);
  font-size: 38px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.app-subtitle {
  font-size: 15px;
  color: var(--text-secondary);
  max-width: 500px;
  margin: 0 auto;
  line-height: 1.5;
}

/* 대시보드 바디 */
.dashboard-main {
  position: relative;
  width: 100%;
}

.result-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: center;
}

.back-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  border-radius: 12px;
  padding: 14px 28px;
  font-family: var(--font-title);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}

/* 에러 카드 */
.error-card {
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.error-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.error-badge {
  background: var(--color-red);
  color: #fff;
  font-family: var(--font-title);
  font-weight: 700;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 6px;
}

.error-title {
  font-family: var(--font-title);
  font-size: 20px;
  font-weight: 700;
}

.error-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.error-msg {
  color: var(--text-secondary);
  background: rgba(239, 68, 68, 0.05);
  border: 1px solid rgba(239, 68, 68, 0.15);
  padding: 16px;
  border-radius: 10px;
  font-size: 14px;
}

.error-back {
  align-self: flex-start;
}

/* 푸터 */
.app-footer {
  text-align: center;
  font-size: 12px;
  color: var(--text-muted);
  margin-top: auto;
  padding-top: 40px;
}

/* 트랜지션 애니메이션 */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
