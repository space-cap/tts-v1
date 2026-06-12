# 🎙️ 긴 글 음성 변환(TTS) 프로젝트 개발 계획서 (Nuxt 3 버전)

안녕하세요! 사용자의 의견(Nuxt 3 사용, OpenAI TTS 우선 탑재 및 엔진 전환 구조 설계, 개인용 우선 개발)을 전적으로 반영하여 수정한 개발 계획서입니다. 10분 이상의 긴 글도 끊김 없이 멋지게 음성으로 변환해봅시다!

---

## 🌟 프로젝트 핵심 설계 방향

1. **Nuxt 3 프레임워크 도입**:
   - 풀스택 웹 프레임워크인 Nuxt 3를 사용해 프론트엔드(Vue 3 컴포넌트)와 백엔드 API(Server Routes)를 하나의 프로젝트로 통합 개발합니다.
2. **유연한 TTS 엔진 추상화 (Provider 패턴)**:
   - 기본적으로 음질이 매우 뛰어난 **OpenAI TTS API**를 사용합니다.
   - 비용이나 필요성에 따라 향후 다른 무료/대안 TTS API(예: Google TTS, 무료 API 등)로 쉽게 전환할 수 있도록, 백엔드 API에서 `TTSProvider` 인터페이스 구조를 설계하여 환경 변수(`TTS_PROVIDER`) 설정 하나로 서비스를 바꿀 수 있게 합니다.
3. **개인용 및 추후 배포 대비**:
   - `.env` 파일에 로컬 API Key를 설정하여 개인용으로 안전하게 실행합니다.
   - 백엔드(Server Routes)를 거쳐 외부 API를 호출하므로 API Key가 사용자 브라우저에 직접 노출되지 않아 추후 그대로 웹 배포를 해도 안전합니다.

---

## 🛠️ 기술 스택 및 라이브러리

- **프레임워크**: Nuxt 3 (Vue 3, Composition API, TypeScript)
- **스타일링**: Vanilla CSS + Nuxt 전용 CSS 구조 (프리미엄 다크 모드, 오디오 웨이브폼 디자인, 매끄러운 반응형 레이아웃)
- **TTS 연동**: OpenAI API (`openai` SDK 또는 직접 HTTP Fetch)
- **클라이언트 사이드 오디오 병합**: Web Audio API (서버 자원을 소모하지 않고 브라우저 메모리 상에서 청크 오디오들을 완벽히 병합)

---

## 🗺️ 구현 로드맵 & 주요 기능

### 1단계: Nuxt 3 프로젝트 설정
- Nuxt 3 프로젝트 생성 및 초기화.
- 필요한 폴더 구조(`server/api`, `pages`, `components`, `composables`, `docs`) 생성.

### 2단계: 백엔드 API 및 TTS 엔진 설계 (`server/api/tts.post.ts`)
- 클라이언트로부터 텍스트 청크를 받아 음성으로 변환해주는 API 구현.
- **Provider 추상화**:
  - `openai`: OpenAI API의 `tts-1` 모델 호출.
  - `mock` 또는 `google`: 비용 절약 및 개발용 대체 프로바이더 연동 준비.
  - `.env` 설정에 따라 프로바이더를 동적으로 선택합니다.

### 3단계: 프론트엔드 핵심 비즈니스 로직 (`composables/useTts.ts`)
- **텍스트 분석 및 분할 (Text Splitter)**:
  - 긴 글을 최대 1,000자~1,500자 내외의 청크 단위로 나눕니다. 문장 종결 어미(마침표, 물음표 등) 및 줄바꿈을 최대한 훼손하지 않고 깔끔하게 끊어줍니다.
- **진행도 큐 제어 (Queue Manager)**:
  - 분할된 청크들을 차례대로 API에 보내 음성을 생성하고, 현재 몇 번째 청크를 작업 중인지 백센트 진행률을 시각화합니다.
- **오디오 병합 (Audio Merger)**:
  - 브라우저의 `AudioContext`를 활용해 응답받은 개별 오디오 블롭들을 합쳐서 하나의 완성된 음성(WAV/MP3)으로 결합합니다.

### 4단계: 프리미엄 UI/UX 구현 (`pages/index.vue` 등)
- 텍스트 입력창, 실시간 진행률 프로그레스 바.
- 변환 완료 후 재생 가능한 오디오 플레이어 및 다운로드 버튼.
- 화사한 그라데이션 포인트와 고급스러운 다크 모드를 가진 프리미엄 UI 디자인.

---

## 📂 파일 구성 계획

### [NEW] 프로젝트 구조 (Nuxt 3)

```text
tts/
├── docs/
│   └── development_plan.md         <-- [이 문서] 최종 개발 계획서
├── server/
│   ├── api/
│   │   └── tts.post.ts             <-- TTS 변환 API (OpenAI/기타 프로바이더 분기 처리)
│   └── utils/
│       ├── tts-providers.ts        <-- TTS 엔진 구현체 (OpenAI, Google 등)
│       └── types.ts                <-- 타입 정의
├── pages/
│   └── index.vue                   <-- 메인 웹 UI 화면
├── components/
│   ├── TtsInput.vue                <-- 텍스트 입력 및 글자 수 표시
│   ├── TtsProgress.vue             <-- 진행 상황 및 청크 변환 큐 모니터
│   └── TtsPlayer.vue               <-- 최종 오디오 재생 및 다운로드
├── composables/
│   └── useTts.ts                   <-- 텍스트 분할, 오디오 요청, 병합 공통 로직
├── assets/
│   └── css/
│       └── main.css                <-- 프리미엄 Vanilla CSS 스타일시트
├── .env.sample                     <-- 환경 변수 템플릿 설정 파일
├── nuxt.config.ts                  <-- Nuxt 3 환경 설정
└── package.json
```

---

## 🙋‍♂️ 사용자 확인 및 선택 사항

> [!IMPORTANT]
> - OpenAI TTS 사용을 위해 본인의 **OpenAI API Key**가 필요합니다. 프로젝트가 생성되면 `.env` 파일에 키를 작성해 주세요.
> - 다른 비용 절감형 대안(예: 간단한 무료 Google TTS 방식 등)도 함께 지원하도록 코드를 구조화할 예정입니다.
> - 위 계획으로 진행하여 Nuxt 3 프로젝트 생성을 시작해도 될까요? 승인해주시면 즉시 구축에 들어가겠습니다! 😊
