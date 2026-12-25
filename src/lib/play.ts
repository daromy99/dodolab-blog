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
  /** 카드 위쪽에 크게 보여 주는 가로형(16:10) 스크린샷 — public/images/play/ 아래 webp */
  image: string;
  /** 스크린샷 대체 텍스트 — 그림이 무엇을 보여 주는지 */
  imageAlt: string;
  /** 한 줄 소개 — 카드 제목 아래에 굵게 */
  pitch: string;
  /** 두세 문장 설명 */
  description: string;
  tags: string[];
}

/** /play 페이지의 한 줄 소개(메타 description·웹페이지 구조화 데이터 공용) */
export const PLAY_TAGLINE = '일상을 조금 더 재밌게 — 도도넥스트가 만드는 가벼운 웹 실험실';
export const PLAY_DESCRIPTION =
  '일상을 조금 더 재밌게 — 도도넥스트가 만드는 가벼운 웹 실험실입니다. 우리 단톡방 성향 월드컵, AI 괴물 연구소, 오늘의 60초 기록 배틀, 우리만의 암구호, 로봇청소기 구조대가 지금 열려 있습니다.';

export const PLAY_EXPERIMENTS: PlayExperiment[] = [
  {
    no: '01',
    emoji: '🏆',
    name: '우리 단톡방 성향 월드컵',
    status: '열림',
    href: '/play/worldcup/',
    image: '/images/play/worldcup.webp',
    imageAlt: '우리 단톡방 성향 월드컵 첫 화면 — 형형색색 말풍선 캐릭터 다섯과 방 선택 안내',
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
    image: '/images/play/monster.webp',
    imageAlt: 'AI 괴물 연구소 제작 화면 — 오늘 기분으로 괴물 만들기와 키워드 선택 버튼',
    pitch: '단어를 조합해 세상에 하나뿐인 괴물을 만들고, 도감을 채워요.',
    description:
      '키워드 두세 개를 섞으면 세상에 하나뿐인 괴물 카드가 나와요. 키워드 24개로 만드는 1,080종 괴물을 도감에 모으고, 내 괴물로 도전장을 만들어 친구에게 보내면 속성 상성과 작전으로 3턴 자동 대결이 펼쳐져요. 이기면 상대 괴물의 부위를 가져와 희귀 부위와 칭호를 열고, 같은 조합에서는 언제나 같은 괴물이 나옵니다.',
    tags: ['도감', '괴물 카드', '수집'],
  },
  {
    no: '03',
    emoji: '⏱️',
    name: '오늘의 60초 기록 배틀',
    status: '열림',
    href: '/play/battle60/',
    image: '/images/play/battle60.webp',
    imageAlt: '오늘의 60초 기록 배틀 첫 화면 — 오늘의 문제와 지금 붙기 버튼, 빨간 스톱워치 캐릭터',
    pitch: '딱 60초, 오늘의 문제로 1등을 가려요.',
    description:
      '매일 같은 문제로 60초 동안 기록을 겨루는 짧은 배틀 게임이에요. 오늘 1등을 찍고 친구에게 "이 기록 깨 봐" 링크를 보내는 게 목표예요. 하루가 지나면 기록이 새로 시작돼서, 내일 또 한 판 하게 됩니다.',
    tags: ['매일 한 판', '기록', '친구 도전'],
  },
  {
    no: '04',
    emoji: '🔐',
    name: '우리만의 암구호',
    status: '열림',
    href: '/play/codeword/',
    image: '/images/play/codeword.webp',
    imageAlt: '우리만의 암구호 제작 화면 — 관계·방식 선택과 노란 말풍선 두 개로 만든 암호 예시',
    pitch: '우리만 아는 말 하나, 말풍선 두 개로 정하고 링크로 약속해요.',
    description:
      '연인·친구·가족·회사·모임 다섯 관계에 맞춰, 말풍선 두 개로 우리만의 암호를 만들어요. 「숨은 뜻 신호」·「비밀 문답」·「짝 단어」 세 가지 방식 중 고르고, 연결 링크를 보내 상대가 「우리 약속 완료!」를 누르면 약속이 끝나요. 암호 문구 서버 저장 0건 — 문구는 링크에 담기고 링크를 가진 사람은 누구나 볼 수 있어요. 30초 전화 상황 연습이 들어간 피싱 방지 가이드도 함께 있어요.',
    tags: ['관계 5종', '링크로 약속 완료', '피싱 방지 가이드'],
  },
  {
    no: '05',
    emoji: '🤖',
    name: '로봇청소기 구조대',
    status: '열림',
    href: '/play/robovac/',
    image: '/images/play/robovac.webp',
    imageAlt: '로봇청소기 구조대 플레이 화면 — 마룻바닥의 양말·레고를 쓸어내며 연쇄 콤보 점수가 오르는 중',
    pitch: '양말·레고·커피 얼룩을 쓸어 치우는 끝없는 거실 청소!',
    description:
      '마룻바닥으로 날아드는 양말·레고·충전선을 빗자루 스와이프로 쓸어내요. 30초마다 레벨업하고 영구 스킬 여덟 가지 중 하나를 골라, 끝없이 이어지는 거실 청소 기록에 도전해요. 커피·주스 얼룩은 물걸레로 닦고, 먼지통이 차면 정비 버튼으로 비워요. 설치도 로그인도 없이 바로 시작하고, 폰과 PC가 같은 오늘·전체 랭킹에서 겨룹니다.',
    tags: ['무한 레벨업', '오늘·전체 랭킹', '빗자루 스와이프'],
  },
];
