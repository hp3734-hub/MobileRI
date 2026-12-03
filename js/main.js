/*
 * 초기화 · 공통 동작
 * config.js의 값을 화면에 채우고, 복사 · 공유 · 스크롤 효과를 연결한다.
 */
(function () {
  const config = INVITE_CONFIG;

  /* ---------- 날짜 문구 (한국 시간 기준) ---------- */
  function formatKoreanDate(dateString) {
    // 기기 시간대와 무관하게 KST로 표시하기 위해 9시간을 더한 뒤 UTC 값으로 읽는다.
    const d = new Date(Date.parse(dateString) + 9 * 60 * 60 * 1000);
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    const hour24 = d.getUTCHours();
    const minute = d.getUTCMinutes();
    const ampm = hour24 < 12 ? '오전' : '오후';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

    return (
      d.getUTCFullYear() + '년 ' +
      (d.getUTCMonth() + 1) + '월 ' +
      d.getUTCDate() + '일 ' +
      weekdays[d.getUTCDay()] + '요일 ' +
      ampm + ' ' + hour12 + '시' +
      (minute ? ' ' + minute + '분' : '')
    );
  }

  /* ---------- 토스트 알림 ---------- */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2000);
  }

  /* ---------- 클립보드 복사 (구형 인앱 브라우저 대비) ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) {
        resolve();
      } else {
        reject(new Error('copy failed'));
      }
    });
  }

  /* ---------- 설정값을 화면에 채우기 ---------- */
  function bindText() {
    const values = {
      title: config.title,
      subtitle: config.subtitle,
      hosts: config.hosts,
      dateText: formatKoreanDate(config.eventDate),
      venueName: config.venue.name,
      venueDetail: config.venue.detail,
      venueAddress: config.venue.address,
    };

    document.querySelectorAll('[data-bind]').forEach(function (el) {
      const key = el.getAttribute('data-bind');
      if (values[key]) {
        el.textContent = values[key];
      } else {
        el.hidden = true;
      }
    });

    document.title = config.title + ' · 초대장';
  }

  function renderMessage() {
    const container = document.getElementById('message');
    config.message.forEach(function (line) {
      const p = document.createElement('p');
      p.textContent = line;
      container.appendChild(p);
    });
  }

  function renderDirections() {
    const list = document.getElementById('directions');
    const items = config.venue.directions || [];
    if (items.length === 0) {
      list.hidden = true;
      return;
    }
    items.forEach(function (item) {
      const row = document.createElement('div');
      row.className = 'directions-row';
      const dt = document.createElement('dt');
      dt.textContent = item.label;
      const dd = document.createElement('dd');
      dd.textContent = item.text;
      row.appendChild(dt);
      row.appendChild(dd);
      list.appendChild(row);
    });
  }

  function renderContacts() {
    const list = document.getElementById('contact-list');
    const contacts = config.contacts || [];
    if (contacts.length === 0) {
      document.getElementById('contact').hidden = true;
      return;
    }
    contacts.forEach(function (contact) {
      const phone = contact.phone.replace(/[^0-9+]/g, '');

      const li = document.createElement('li');
      li.className = 'contact-item';

      const label = document.createElement('span');
      label.className = 'contact-label';
      label.textContent = contact.label;

      const actions = document.createElement('div');
      actions.className = 'contact-actions';

      const call = document.createElement('a');
      call.className = 'btn';
      call.href = 'tel:' + phone;
      call.textContent = '전화';
      call.setAttribute('aria-label', contact.label + '에게 전화하기');

      const sms = document.createElement('a');
      sms.className = 'btn';
      sms.href = 'sms:' + phone;
      sms.textContent = '문자';
      sms.setAttribute('aria-label', contact.label + '에게 문자 보내기');

      actions.appendChild(call);
      actions.appendChild(sms);
      li.appendChild(label);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  /* ---------- 버튼 동작 ---------- */
  function bindButtons() {
    document.getElementById('copy-address').addEventListener('click', function () {
      copyText(config.venue.address)
        .then(function () {
          toast('주소가 복사되었습니다.');
        })
        .catch(function () {
          toast('복사하지 못했습니다. 주소를 길게 눌러 복사해 주세요.');
        });
    });

    document.getElementById('share-link').addEventListener('click', function () {
      const url = window.location.href.split('#')[0];
      if (navigator.share) {
        navigator
          .share({ title: config.title, text: '초대장을 보내드립니다.', url: url })
          .catch(function () {
            // 사용자가 공유 창을 닫은 경우 — 아무것도 하지 않는다.
          });
        return;
      }
      copyText(url)
        .then(function () {
          toast('초대장 링크가 복사되었습니다.');
        })
        .catch(function () {
          toast('링크를 복사하지 못했습니다.');
        });
    });
  }

  /* ---------- 스크롤 등장 효과 ---------- */
  function setupReveal() {
    const targets = document.querySelectorAll('.section');
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    targets.forEach(function (el) {
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  /* ---------- 시작 ---------- */
  bindText();
  renderMessage();
  renderDirections();
  renderContacts();
  InviteDday.start(config.eventDate);
  InviteMap.render(config.venue, toast);
  bindButtons();
  setupReveal();
})();
