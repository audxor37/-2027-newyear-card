/*
 * 2027 신년 부적 · 운영 설정 파일
 * 배포 전에 이 파일 하나만 고치면 됩니다.
 *  - site.url        : 배포된 주소 (공유 링크·OG 주소에 사용)
 *  - adMode          : 'off' | 'preview' | 'live'
 *  - ads             : Google AdSense / Kakao AdFit 슬롯 ID
 *  - affiliate       : 「2027 행운템」 쿠팡파트너스 링크·대가성 문구
 */
(function (root) {
  'use strict';

  var CONFIG = {
    site: {
      name: '2027 정미년 신년 부적',
      // GitHub Pages 배포 주소 (끝에 / 없이). 비워 두면 현재 접속 주소(location)를 사용합니다.
      url: 'https://audxor37.github.io/-2027-newyear-card',
      shareTitle: '2027 정미년, 내 신년 부적은?',
      shareHashtags: ['#2027신년운세', '#정미년부적', '#신년부적테스트'],
      ogImage: 'og-image.png'
    },

    /*
     * 광고 모드
     *   'off'     : 광고 코드 없음 (기본값 — 깔끔한 무광고 상태)
     *   'preview' : 관리자용 점선 자리만 표시 (광고 스크립트는 로드하지 않음)
     *   'live'    : 아래 ads 값이 채워진 슬롯만 실제 광고로 게재
     */
    adMode: 'off',

    ads: {
      adsense: {
        client: '', // 예: 'ca-pub-1234567890123456'
        slots: {
          intro: '',  // 인트로 하단
          result: '', // 결과 본문 중간
          bottom: ''  // 결과 하단
        }
      },
      adfit: {
        units: {
          intro: '',  // 예: 'DAN-xxxxxxxxxxxx'
          result: '',
          bottom: ''
        },
        width: 320,
        height: 100
      }
    },

    /* 「2027 행운템」 제휴 카드 (4대 축별 1개) */
    affiliate: {
      enabled: true,
      // 공정거래위원회 대가성 문구 — affiliate: true 인 링크가 표시될 때 자동으로 함께 보입니다.
      disclosure: '이 페이지는 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
      // url 이 비어 있으면 이 검색 주소로 연결됩니다(제휴 아님 → 대가성 문구 미표시).
      searchBase: 'https://www.coupang.com/np/search?q=',
      items: {
        wealth: {
          name: '2027 머니 다이어리',
          hook: '들어오고 나가는 돈을 눈으로 보면, 새는 돈이 보여요.',
          query: '2027 가계부 다이어리',
          cta: '쿠팡에서 찾아보기',
          url: '',           // 쿠팡파트너스 단축링크를 넣으면 그 링크로 연결됩니다
          affiliate: false   // 파트너스 링크로 바꿀 때 true
        },
        love: {
          name: '따뜻한 무드등',
          hook: '하루 끝에 방을 포근하게 밝혀 줄 작은 불빛 하나.',
          query: '무드등 스탠드',
          cta: '쿠팡에서 찾아보기',
          url: '',
          affiliate: false
        },
        career: {
          name: '데스크 오거나이저 세트',
          hook: '책상이 정리되면 머릿속도 정리돼요. 집중의 첫 단추.',
          query: '데스크 오거나이저',
          cta: '쿠팡에서 찾아보기',
          url: '',
          affiliate: false
        },
        vitality: {
          name: '보온 텀블러',
          hook: '따뜻한 차 한 잔을 매일 들고 다니는 작은 습관.',
          query: '스테인리스 텀블러',
          cta: '쿠팡에서 찾아보기',
          url: '',
          affiliate: false
        }
      }
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
  root.NY2027_CONFIG = CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
