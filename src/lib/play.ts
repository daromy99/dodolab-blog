// 「Play · 실험실」에서 선보일 가벼운 웹 실험 목록. /play 페이지와 홈 배너가 같은 데이터를 쓴다.
// 공개된 실험만 href 를 둔다 — 누를 수 없는 링크를 걸지 않고, 준비 중인 실험은 상태만 보여 준다.

export const PLAY_STATUSES = ['열림', '제작 중', '기획 중'] as const;
export type PlayStatus = (typeof PLAY_STATUSES)[number];

export interface PlayExperiment {
  /** 카드에 찍히는 표시 순서(01~) */
  no: string;
  /** 카드 왼쪽 타일에 넣는 이모지 한 글자 */
  emoji: string;
  name: string;
  /** 준비 상태 — '열림' 인 실험은 href 를 함께 두고 카드에 플레이 버튼을 단다 */
  status: PlayStatus;
  /** 공개된 실험의 플레이 주소. 아직 준비 중인 실험에는 넣지 않는다 */
  href?: string;
  /** 한 줄 소개 — 카드 제목 아래에 굵게 */
  pitch: string;
  /** 두세 문장 설명 */
  description: string;
  tags: string[];
}

/** /play 페이지의 한 줄 소개(메타 description·웹페이지 구조화 데이터 공용) */
export const PLAY_TAGLINE = '일상을 조금 더 재밌게 — 도도넥스트가 만드는 가벼운 웹 실험실';
export const PLAY_DESCRIPTION =
  '일상을 조금 더 재밌게 — 도도넥스트가 만드는 가벼운 웹 실험실입니다. 우리 단톡방 성향 월드컵, AI 괴물 연구소, 오늘의 60초 기록 배틀, 우리 가족 암구호가 지금 열려 있습니다.';

export const PLAY_EXPERIMENTS: PlayExperiment[] = [
  {
    no: '01',
    emoji: '🏆',
    name: '우리 단톡방 성향 월드컵',
    status: '열림',
    href: '/play/worldcup/',
    pitch: '우리 방에서 제일 먼저 잠수 타는 사람은 누구?',
    description:
      '몇 가지 질문에 가볍게 고르고 나면, 우리 단톡방 사람들의 성향을 웃음 포인트로 정리해 주는 게임이에요. 혼자 해도 재밌고, 방 코드를 받아 친구들이 같이 참여하면 방 전체 순위와 반전 결과가 열립니다. 닉네임만 적으면 바로 시작하고, 로그인은 없어요.',
    tags: ['단톡방', '성향 테스트', '같이 하기'],
  },
  {
    no: '02',
    emoji: '👾',
    name: 'AI 괴물 연구소',
    status: '열림',
    href: '/play/monster/',
    pitch: '단어를 조합해 세상에 하나뿐인 괴물을 만들고, 도감을 채워요.',
    description:
      '키워드 두세 개를 섞으면 세상에 하나뿐인 괴물 카드가 나와요. 키워드 24개로 만드는 1,080종 괴물을 도감에 모으고, 내가 만든 괴물을 친구에게 자랑하거나 가위바위보 대결을 걸 수 있어요. 같은 조합에서는 언제나 같은 괴물이 나옵니다.',
    tags: ['도감', '괴물 카드', '수집'],
  },
  {
    no: '03',
    emoji: '⏱️',
    name: '오늘의 60초 기록 배틀',
    status: '열림',
    href: '/play/battle60/',
    pitch: '딱 60초, 오늘의 문제로 1등을 가려요.',
    description:
      '매일 같은 문제로 60초 동안 기록을 겨루는 짧은 배틀 게임이에요. 오늘 1등을 찍고 친구에게 "이 기록 깨 봐" 링크를 보내는 게 목표예요. 하루가 지나면 기록이 새로 시작돼서, 내일 또 한 판 하게 됩니다.',
    tags: ['매일 한 판', '기록', '친구 도전'],
  },
  {
    no: '04',
    emoji: '🔐',
    name: '우리 가족 암구호',
    status: '열림',
    href: '/play/family-code',
    pitch: '엄마 목소리로 온 급한 전화, 진짜 엄마일까요?',
    description:
      '가짜 목소리 전화에 얼마나 침착한지 다섯 문항으로 1분 만에 점검하고, 30초 전화 상황 연습으로 미리 대응을 익혀요. 점검을 마치면 가족에게 보낼 약속 요청 문구를 나눌 수 있고, 암구호 힌트를 적은 냉장고 수칙 카드는 이미지로 저장하거나 인쇄할 수 있어요. 적은 내용은 서버로 보내지 않습니다.',
    tags: ['가족', '보이스피싱 예방', '인쇄 카드'],
  },
];
