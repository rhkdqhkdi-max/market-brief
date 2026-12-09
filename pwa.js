// 홈 화면 웹앱 전용: 알림 켜기, 구독 코드 복사, 아이콘 배지 지우기
{
  const VAPID = 'BIpO_6-dUnAKkqYJ7We_b0iBL8iaf79ZPEL8kI_SeeRdqQsYE-4cXkp5sZaqtC5w3Pipv0ZgGPfvhpG-NE9GXmk';
  const key = b => { const r = atob((b + '='.repeat((4 - b.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const clearBadge = () => { try { navigator.clearAppBadge && navigator.clearAppBadge().catch(() => {}); } catch (_) {} };
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (_) { return null; } };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  const st = document.createElement('style');
  st.textContent = '.pwa{margin:14px 0 4px;padding:14px 16px;border:1.5px solid var(--line);border-radius:12px;background:var(--panel)}.pwa p{margin:6px 0 10px;font-size:15px}.pwa textarea{width:100%;height:84px;font:13px/1.4 monospace;margin:0 0 10px;border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--bg);color:var(--ink)}.pwa .ok+.ok{margin-left:8px}';
  document.head.appendChild(st);
  const card = document.createElement('div');
  card.className = 'pwa'; card.hidden = true;
  card.innerHTML = '<b>휴대폰 아이콘 알림</b><p id="pwa-msg"></p><textarea id="pwa-sub" readonly hidden></textarea><button id="pwa-on" class="ok" type="button">알림 켜기</button><button id="pwa-share" class="ok" type="button" hidden>지점장에게 보내기</button><button id="pwa-copy" class="ok" type="button" hidden>코드 복사</button>';
  document.querySelector('header').appendChild(card);
  const $ = id => document.getElementById(id);
  const msg = t => { $('pwa-msg').textContent = t; card.hidden = false; };
  const showSub = s => {
    $('pwa-sub').value = JSON.stringify(s); $('pwa-sub').hidden = false; $('pwa-copy').hidden = false; $('pwa-on').hidden = true;
    $('pwa-share').hidden = !navigator.share;
    msg(navigator.share ? '알림이 켜졌다. "지점장에게 보내기"를 눌러 카카오톡으로 코드를 한 번만 보내 주면, 등록 후 매일 아침 아이콘에 숫자가 뜬다.' : '알림이 켜졌다. 아래 코드를 복사해서 지점장에게 한 번만 보내 주면, 등록 후 매일 아침 아이콘에 숫자가 뜬다.');
  };
  $('pwa-share').addEventListener('click', () => {
    navigator.share({ title: '시장 브리핑 알림 코드', text: $('pwa-sub').value })
      .then(() => { store('pwa-sent', '1'); msg('보냈다. 지점장이 등록하면 다음 아침 갱신부터 아이콘에 숫자가 뜬다.'); })
      .catch(() => {});
  });
  $('pwa-copy').addEventListener('click', () => {
    navigator.clipboard.writeText($('pwa-sub').value)
      .then(() => { store('pwa-sent', '1'); msg('복사됐다. 카카오톡 \'나와의 채팅\' 등으로 PC에 보내서 클로드에게 붙여 넣어 달라.'); })
      .catch(() => { $('pwa-sub').select(); msg('코드 칸을 길게 눌러 전체 선택 후 복사해 달라.'); });
  });

  // 홈 화면 앱은 다시 열어도 새로고침되지 않는다: 10분 넘게 닫혀 있었으면 다시 연 순간 최신으로 새로고침
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 10 * 60000) location.reload();
  });

  // '확인했어요'를 누르거나 새 소식이 없으면 아이콘 숫자도 지운다
  const ok = $('ok'); if (ok) ok.addEventListener('click', clearBadge);
  const badge = $('badge'); if (!badge || badge.hidden) clearBadge();

  if ('serviceWorker' in navigator && 'PushManager' in window) {
    navigator.serviceWorker.register('sw.js').then(async reg => {
      if (!standalone) { $('pwa-on').hidden = true; if (!store('pwa-sent')) msg('아이콘 숫자 알림을 받으려면 Safari 공유 버튼 → "홈 화면에 추가"로 설치한 뒤, 홈 화면 아이콘으로 열어 달라.'); return; }
      const sub = await reg.pushManager.getSubscription();
      if (sub && Notification.permission === 'granted') { if (!store('pwa-sent')) showSub(sub); return; }
      msg('알림을 켜면 대시보드가 갱신될 때 홈 화면 아이콘에 빨간 숫자가 뜬다.');
      $('pwa-on').addEventListener('click', async () => {
        try {
          const p = await Notification.requestPermission();
          if (p !== 'granted') { msg('알림이 꺼져 있다. 설정 → 알림 → 시장 브리핑에서 허용한 뒤 다시 눌러 달라.'); return; }
          showSub(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(VAPID) }));
        } catch (e) { msg('알림 켜기에 실패했다: ' + e.message); }
      });
    }).catch(() => {});
  }
}
