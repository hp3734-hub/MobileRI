/*
 * D-Day · 카운트다운
 * 모든 날짜 계산은 한국 시간(KST, UTC+9) 기준이다.
 * 기기의 시간대 설정과 상관없이 같은 결과가 나온다.
 */
const InviteDday = (function () {
  const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;

  // 주어진 시각이 한국 날짜로 며칠째인지 (1970-01-01 KST 기준 일수)
  function kstDayNumber(ms) {
    return Math.floor((ms + KST_OFFSET_MS) / DAY_MS);
  }

  /*
   * 남은 시간 계산 (화면과 무관한 순수 함수)
   * dayDiff: 한국 날짜 기준 날짜 차이 (양수 = 행사 전, 0 = 당일, 음수 = 행사 후)
   * remainingMs: 행사 시작 시각까지 남은 밀리초 (지났으면 0 이하)
   */
  function calculate(eventDateString, nowMs) {
    const eventMs = Date.parse(eventDateString);
    if (Number.isNaN(eventMs)) {
      throw new Error('eventDate 형식이 올바르지 않습니다: ' + eventDateString);
    }

    const remainingMs = eventMs - nowMs;
    const dayDiff = kstDayNumber(eventMs) - kstDayNumber(nowMs);
    const safeMs = Math.max(remainingMs, 0);

    return {
      dayDiff: dayDiff,
      remainingMs: remainingMs,
      days: Math.floor(safeMs / DAY_MS),
      hours: Math.floor((safeMs % DAY_MS) / (60 * 60 * 1000)),
      minutes: Math.floor((safeMs % (60 * 60 * 1000)) / (60 * 1000)),
      seconds: Math.floor((safeMs % (60 * 1000)) / 1000),
    };
  }

  // 배지 문구: D-N / D-Day / D+N
  function badgeText(dayDiff) {
    if (dayDiff > 0) return 'D-' + dayDiff;
    if (dayDiff === 0) return 'D-Day';
    return 'D+' + Math.abs(dayDiff);
  }

  // 안내 문구
  function messageText(result) {
    if (result.dayDiff > 0) {
      return '행사까지 ' + result.dayDiff + '일 남았습니다.';
    }
    if (result.dayDiff === 0 && result.remainingMs > 0) {
      return '바로 오늘입니다! 곧 만나요.';
    }
    if (result.dayDiff === 0) {
      return '오늘 행사가 시작되었습니다.';
    }
    return '행사가 종료되었습니다. 함께해 주셔서 감사합니다.';
  }

  function pad(num) {
    return num < 10 ? '0' + num : String(num);
  }

  /* ---------- 화면 갱신 ---------- */
  let timerId = null;
  let els = null;

  function render(eventDateString) {
    const result = calculate(eventDateString, Date.now());

    els.badge.textContent = badgeText(result.dayDiff);
    els.message.textContent = messageText(result);

    if (result.remainingMs > 0) {
      els.countdown.hidden = false;
      els.days.textContent = String(result.days);
      els.hours.textContent = pad(result.hours);
      els.minutes.textContent = pad(result.minutes);
      els.seconds.textContent = pad(result.seconds);
    } else {
      // 시작 시각이 지나면 카운트다운을 숨기고 타이머를 멈춘다.
      els.countdown.hidden = true;
      stop();
    }
  }

  function stop() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function start(eventDateString) {
    els = {
      badge: document.getElementById('dday-badge'),
      message: document.getElementById('dday-message'),
      countdown: document.getElementById('countdown'),
      days: document.getElementById('cd-days'),
      hours: document.getElementById('cd-hours'),
      minutes: document.getElementById('cd-minutes'),
      seconds: document.getElementById('cd-seconds'),
    };

    const tick = function () {
      render(eventDateString);
    };

    stop();
    tick();
    if (Date.parse(eventDateString) > Date.now()) {
      timerId = setInterval(tick, 1000);
    }

    // 백그라운드 탭에서는 타이머가 느려질 수 있으므로 돌아오면 즉시 다시 계산한다.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') tick();
    });
  }

  return {
    calculate: calculate,
    badgeText: badgeText,
    messageText: messageText,
    start: start,
    stop: stop,
  };
})();
