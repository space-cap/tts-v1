<template>
  <div class="glass-card tts-input-card">
    <div class="input-header">
      <span class="step-badge">INPUT</span>
      <h2 class="section-title">변환할 텍스트 입력</h2>
    </div>

    <div class="input-body">
      <!-- 텍스트 입력창 -->
      <textarea
        v-model="text"
        placeholder="음성으로 변환하고 싶은 긴 글을 자유롭게 입력해 주세요. (10분 이상의 긴 텍스트도 자동으로 나누어 처리합니다.)"
        class="text-input-area"
        :disabled="isProcessing"
      ></textarea>
      
      <!-- 글자 수 지시자 -->
      <div class="char-counter">
        <span class="count-num" :class="{ 'over-limit': text.length > 50000 }">
          {{ text.length.toLocaleString() }}
        </span>
        <span class="count-max">자</span>
      </div>
    </div>

    <!-- 설정 영역 -->
    <div class="settings-grid">
      <!-- 목소리 설정 -->
      <div class="setting-item">
        <label class="setting-label">음성 선택 (Voice)</label>
        <div class="select-wrapper">
          <select v-model="voice" :disabled="isProcessing" class="custom-select">
            <option v-for="v in voices" :key="v.id" :value="v.id">
              {{ v.name }} - {{ v.desc }}
            </option>
          </select>
        </div>
      </div>

      <!-- 모델 설정 -->
      <div class="setting-item">
        <label class="setting-label">모델 품질 (Model)</label>
        <div class="select-wrapper">
          <select v-model="model" :disabled="isProcessing" class="custom-select">
            <option value="tts-1">tts-1 (기본, 속도 지향)</option>
            <option value="tts-1-hd">tts-1-hd (고해상도 음질)</option>
          </select>
        </div>
      </div>

      <!-- 속도 설정 -->
      <div class="setting-item">
        <label class="setting-label">말하기 속도 (Speed)</label>
        <div class="select-wrapper">
          <select v-model.number="speed" :disabled="isProcessing" class="custom-select">
            <option v-for="s in speeds" :key="s" :value="s">
              {{ s.toFixed(2) }}배속 {{ s === 1.0 ? '(기본)' : '' }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- 실행 버튼 -->
    <button
      @click="handleSubmit"
      class="convert-btn"
      :disabled="isProcessing || !text.trim()"
    >
      <span class="btn-glow"></span>
      <span class="btn-text">음성으로 변환하기 🚀</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const props = defineProps<{
  status: string;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: { text: string; options: { voice: string; model: string; speed: number } }): void;
}>();

const text = ref('');
const voice = ref('alloy');
const model = ref('tts-1');
const speed = ref(1.0);

const isProcessing = computed(() => {
  return ['splitting', 'processing', 'merging'].includes(props.status);
});

const voices = [
  { id: 'alloy', name: 'Alloy', desc: '중성적이고 균형 잡힌 목소리' },
  { id: 'echo', name: 'Echo', desc: '신뢰감을 주는 남성 목소리' },
  { id: 'fable', name: 'Fable', desc: '내레이션에 적합한 깊은 목소리' },
  { id: 'onyx', name: 'Onyx', desc: '차분하고 묵직한 남성 목소리' },
  { id: 'nova', name: 'Nova', desc: '에너지 있고 맑은 여성 목소리' },
  { id: 'shimmer', name: 'Shimmer', desc: '지적이고 차분한 여성 목소리' },
];

const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

function handleSubmit() {
  if (!text.value.trim() || isProcessing.value) return;
  emit('submit', {
    text: text.value,
    options: {
      voice: voice.value,
      model: model.value,
      speed: speed.value,
    },
  });
}
</script>

<style scoped>
.tts-input-card {
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.input-header {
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

.input-body {
  position: relative;
  width: 100%;
}

.text-input-area {
  width: 100%;
  min-height: 250px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  color: var(--text-primary);
  padding: 20px;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
  resize: vertical;
  transition: all 0.3s ease;
  outline: none;
}

.text-input-area:focus {
  border-color: var(--border-focus);
  background: rgba(255, 255, 255, 0.05);
  box-shadow: 0 0 15px rgba(139, 92, 246, 0.15);
}

.text-input-area:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.char-counter {
  position: absolute;
  bottom: 15px;
  right: 20px;
  background: rgba(0, 0, 0, 0.4);
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  gap: 4px;
}

.count-num {
  font-weight: 600;
  color: var(--color-cyan);
}

.count-num.over-limit {
  color: var(--color-red);
}

.count-max {
  color: var(--text-muted);
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.setting-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.setting-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.select-wrapper {
  position: relative;
  width: 100%;
}

.select-wrapper::after {
  content: '▼';
  font-size: 9px;
  color: var(--text-muted);
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}

.custom-select {
  width: 100%;
  appearance: none;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  color: var(--text-primary);
  padding: 12px 35px 12px 15px;
  font-size: 14px;
  outline: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.custom-select:focus {
  border-color: var(--border-focus);
  background: rgba(255, 255, 255, 0.05);
}

.custom-select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.custom-select option {
  background: var(--bg-deep);
  color: var(--text-primary);
}

.convert-btn {
  position: relative;
  width: 100%;
  background: var(--accent-gradient);
  border: none;
  border-radius: 12px;
  color: #fff;
  padding: 16px;
  font-family: var(--font-title);
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.3s ease;
  display: flex;
  justify-content: center;
  align-items: center;
}

.convert-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(139, 92, 246, 0.35);
}

.convert-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.convert-btn:disabled {
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-muted);
  border: 1px solid var(--border-color);
  cursor: not-allowed;
}

.btn-text {
  position: relative;
  z-index: 2;
}

.btn-glow {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: var(--accent-gradient-hover);
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 1;
}

.convert-btn:hover:not(:disabled) .btn-glow {
  opacity: 1;
}
</style>
