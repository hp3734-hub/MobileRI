/*
 * 장소 지도 · 길찾기
 * API 키가 필요 없는 구글 지도 임베드로 위치를 보여주고,
 * 국내 지도 앱(카카오맵 · 네이버 지도 · 티맵)으로 길찾기를 연결한다.
 */
const InviteMap = (function () {
  function isMobile() {
    return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  function renderMap(container, venue) {
    const iframe = document.createElement('iframe');
    iframe.src =
      'https://maps.google.com/maps?q=' +
      venue.lat + ',' + venue.lng +
      '&z=16&hl=ko&output=embed';
    iframe.title = venue.name + ' 위치 지도';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.allowFullscreen = true;
    container.appendChild(iframe);
  }

  function makeLinkButton(label, href) {
    const a = document.createElement('a');
    a.className = 'btn';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = label;
    return a;
  }

  function renderNavButtons(container, venue, toast) {
    const name = encodeURIComponent(venue.name);

    // 카카오맵: 목적지로 바로 길찾기
    container.appendChild(
      makeLinkButton(
        '카카오맵',
        'https://map.kakao.com/link/to/' + name + ',' + venue.lat + ',' + venue.lng
      )
    );

    // 네이버 지도: 주소로 검색
    container.appendChild(
      makeLinkButton(
        '네이버 지도',
        'https://map.naver.com/p/search/' + encodeURIComponent(venue.address)
      )
    );

    // 티맵: 웹 링크가 없어 앱 스킴으로 연다 (휴대폰에 앱이 있어야 함)
    const tmap = document.createElement('button');
    tmap.type = 'button';
    tmap.className = 'btn';
    tmap.textContent = '티맵';
    tmap.addEventListener('click', function () {
      if (!isMobile()) {
        toast('티맵은 휴대폰에서 이용할 수 있습니다.');
        return;
      }
      window.location.href =
        'tmap://route?goalname=' + name +
        '&goalx=' + venue.lng +
        '&goaly=' + venue.lat;
    });
    container.appendChild(tmap);
  }

  function render(venue, toast) {
    renderMap(document.getElementById('map-wrap'), venue);
    renderNavButtons(document.getElementById('nav-buttons'), venue, toast);
  }

  return { render: render };
})();
