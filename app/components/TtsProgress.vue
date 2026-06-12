<template>
  <div class="glass-card progress-card">
    <div class="progress-header">
      <span class="step-badge pulsing-glow">CONVERTING</span>
      <h2 class="section-title">음성 변환 진행 상황</h2>
    </div>

    <div class="progress-body">
      <!-- 상태 텍스트 안내 -->
      <div class="status-info">
        <p class="status-msg">{{ statusMessage }}</p>
        <p v-if="status === 'processing'" class="chunk-indicator">
          청크 진행도: <span class="highlight">{{ currentChunkIndex }}</span> / <span class="total">{{ totalChunks }}</span>
        </p>
      </div>

      <!-- 프로그레스 게이지 바 -->
      <div class="progress-bar-container">
        <div class="progress-bar-fill" :style="{ width: progress + '%' }">
          <span class="progress-glow"></span>
        </div>
      </div>

      <div class="progress-percentage">
        <span>{{ progress }}%</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  status: string;
  progress: number;
  currentChunkIndex: number;
  totalChunks: number;
}>();

const statusMessage = computed(() => {
  switch (props.status) {
    case 'splitting':
      return '📥 긴 텍스트를 문장 단위로 분해하고 있어요...';
    case 'processing':
      return `🎙️ 분할된 텍스트를 OpenAI TTS API를 통해 음성으로 변환 중입니다. (청크당 1,000자 내외)`;
    case 'merging':
      return '🧩 브라우저 Web Audio API를 사용해 오디오 버퍼를 하나로 병합하는 중입니다...';
    default:
      return '⚙️ 처리하는 중...';
  }
});
</script>

<style scoped>
.progress-card {
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.progress-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.step-badge {
  background: var(--accent-gradient);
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

.progress-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.status-msg {
  font-size: 15px;
  color: var(--text-primary);
  font-weight: 500;
}

.chunk-indicator {
  font-size: 13px;
  color: var(--text-secondary);
}

.highlight {
  color: var(--color-cyan);
  font-weight: 600;
}

.total {
  color: var(--text-muted);
}

.progress-bar-container {
  width: 100%;
  height: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-color);
  border-radius: 20px;
  overflow: hidden;
  position: relative;
}

.progress-bar-fill {
  height: 100%;
  background: var(--accent-gradient);
  border-radius: 20px;
  position: relative;
  transition: width 0.4s cubic-bezier(0.1, 0.8, 0.25, 1);
}

.progress-glow {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 30px;
  background: rgba(255, 255, 255, 0.4);
  filter: blur(5px);
  opacity: 0.8;
  animation: shine 1.5s infinite linear;
}

@keyframes shine {
  from {
    transform: translateX(-100px) skewX(-15deg);
  }
  to {
    transform: translateX(300px) skewX(-15deg);
  }
}

.progress-percentage {
  display: flex;
  justify-content: flex-end;
  font-family: var(--font-title);
  font-size: 16px;
  font-weight: 700;
  color: var(--color-purple);
}
</style>
