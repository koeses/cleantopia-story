'use strict';

(() => {
  const storageKey = 'cleantopia-story-demo-v1';
  const byId = id => document.getElementById(id);
  const form = byId('story-form');
  const titleInput = byId('story-heading');
  const storyInput = byId('story-text');
  const garmentInput = byId('story-garment');
  const couponDialog = byId('coupon-dialog');
  const clearDialog = byId('clear-dialog');
  const logo = document.querySelector('.brand img');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const discount = window.CLEANTOPIA_CAMPAIGN.discountWon;
  const benefit = Number.isSafeInteger(discount) && discount > 0
    ? new Intl.NumberFormat('ko-KR').format(discount) + '원 할인'
    : '할인 쿠폰';

  let record = readRecord();
  let persistent = true;
  let returnFocus;
  let toastTimer;

  for (const element of document.querySelectorAll('[data-benefit]')) element.textContent = benefit;

  function readRecord() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved || saved.version !== 1 || typeof saved.story !== 'string' ||
          saved.story.trim().length < 5 || saved.story.length > 300 ||
          !/^STORY-DEMO-[A-F0-9]{6}$/.test(saved.code)) return null;
      const garment = saved.garment === '양복' ? '정장' : saved.garment;
      const validGarment = Array.from(garmentInput.options).some(option => option.value === garment);
      return {
        version: 1,
        title: typeof saved.title === 'string' && saved.title.trim() ? saved.title.slice(0, 40) : '내 옷에 담긴 이야기',
        garment: validGarment ? garment : '그 밖의 옷',
        story: saved.story,
        code: saved.code,
        orderDone: saved.orderDone === true
      };
    } catch {
      return null;
    }
  }

  function saveRecord() {
    try {
      if (record) localStorage.setItem(storageKey, JSON.stringify(record));
      else localStorage.removeItem(storageKey);
      persistent = true;
    } catch {
      persistent = false;
    }
  }

  function newCode() {
    const bytes = new Uint8Array(3);
    window.crypto.getRandomValues(bytes);
    return 'STORY-DEMO-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function scrollTo(element) {
    element.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  function showToast(message) {
    const toast = byId('toast');
    clearTimeout(toastTimer);
    toast.hidden = false;
    toast.textContent = message;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3600);
  }

  function renderRecord() {
    byId('story-success').hidden = !record;
    form.hidden = !!record;
    byId('my-coupon').hidden = !record;
    byId('clear-data').hidden = !record;
    byId('view-coupon').hidden = !record;
    byId('coupon-start').hidden = !!record;
    byId('love-next').textContent = record ? '내 체험 쿠폰 이어보기' : '체험 쿠폰 알아보기';
    byId('coupon-status').textContent = record
      ? '체험 쿠폰이 준비됐어요. 코드를 복사하거나 이미지로 간직할 수 있어요.'
      : '사연을 남기면 다음 수거·배달 시연용 할인 쿠폰을 받을 수 있어요.';
    if (!record) {
      for (const id of ['saved-title', 'saved-garment', 'saved-story', 'coupon-code', 'coupon-feedback']) {
        byId(id).textContent = '';
      }
      return;
    }
    byId('saved-title').textContent = record.title;
    byId('saved-garment').textContent = record.garment;
    byId('saved-story').textContent = record.story;
    byId('coupon-code').textContent = record.code;
    byId('storage-note').textContent = persistent
      ? '이 기기에만 저장했어요. 사연은 서버로 전송되지 않았어요.'
      : '저장소가 제한되어 페이지를 닫으면 이 사연이 사라져요.';
  }

  function updateStoryInput() {
    byId('char-count').textContent = storyInput.value.length;
    storyInput.removeAttribute('aria-invalid');
    byId('story-error').hidden = true;
  }

  function updateTitleInput() {
    titleInput.removeAttribute('aria-invalid');
    byId('title-error').hidden = true;
  }

  titleInput.addEventListener('input', updateTitleInput);
  storyInput.addEventListener('input', updateStoryInput);
  byId('use-example').addEventListener('click', () => {
    const examples = {
      셔츠: ['졸업식에서 입었던 셔츠', '졸업식 날 가족과 사진을 찍을 때 입은 셔츠예요. 옷장을 열면 그날의 웃음이 생각나요.'],
      코트: ['부모님께 선물 받은 코트', '첫 겨울에 부모님이 선물해주신 코트예요. 추운 날 입으면 그날의 따뜻한 마음이 떠올라요.'],
      정장: ['첫 면접에서 입었던 정장', '첫 면접 날 아버지가 건네주신 정장이에요. 입을 때마다 그날의 응원이 생각나요.'],
      '그 밖의 옷': ['함께한 여행의 추억', '소중한 사람과 여행할 때 즐겨 입던 옷이에요. 옷을 꺼낼 때마다 그때의 풍경이 떠올라요.']
    };
    const [title, story] = examples[garmentInput.value] || examples['그 밖의 옷'];
    titleInput.value = title;
    storyInput.value = story;
    updateTitleInput();
    updateStoryInput();
    titleInput.focus({ preventScroll: true });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const story = storyInput.value.trim();
    if (!title || title.length > 40) {
      byId('title-error').hidden = false;
      titleInput.setAttribute('aria-invalid', 'true');
      titleInput.focus();
      return;
    }
    if (story.length < 5 || story.length > 300) {
      byId('story-error').textContent = '사연을 5자 이상, 300자 이내로 적어주세요.';
      byId('story-error').hidden = false;
      storyInput.setAttribute('aria-invalid', 'true');
      storyInput.focus();
      return;
    }
    record = { version: 1, title, garment: garmentInput.value, story, code: record?.code || newCode(), orderDone: record?.orderDone || false };
    saveRecord();
    renderRecord();
    byId('success-title').focus({ preventScroll: true });
    scrollTo(byId('story-input-area'));
  });
  byId('edit-story').addEventListener('click', () => {
    form.hidden = false;
    byId('story-success').hidden = true;
    titleInput.value = record.title;
    storyInput.value = record.story;
    garmentInput.value = record.garment;
    updateTitleInput();
    updateStoryInput();
    titleInput.focus();
  });

  function openDialog(dialog) {
    returnFocus = document.activeElement;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }

  for (const dialog of [couponDialog, clearDialog]) {
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      if (returnFocus?.isConnected && returnFocus.getClientRects().length) {
        returnFocus.focus({ preventScroll: true });
      }
    });
  }
  for (const button of document.querySelectorAll('[data-close]')) {
    button.addEventListener('click', () => byId(button.dataset.close).close());
  }

  function syncOrder() {
    byId('order-demo').hidden = true;
    byId('order-complete').hidden = !record.orderDone;
    byId('try-order').hidden = record.orderDone;
  }

  function showCoupon() {
    if (!record) return;
    syncOrder();
    byId('coupon-feedback').textContent = '';
    couponDialog.scrollTop = 0;
    openDialog(couponDialog);
  }

  for (const button of document.querySelectorAll('#view-coupon, #my-coupon, [data-open-coupon]')) {
    button.addEventListener('click', showCoupon);
  }
  byId('try-order').addEventListener('click', () => {
    byId('order-demo').hidden = false;
    byId('try-order').hidden = true;
    byId('order-title').focus();
  });
  byId('complete-order').addEventListener('click', () => {
    record.orderDone = true;
    saveRecord();
    syncOrder();
    byId('order-complete-title').focus();
  });

  byId('clear-data').addEventListener('click', () => openDialog(clearDialog));
  byId('confirm-clear').addEventListener('click', () => {
    record = null;
    saveRecord();
    form.reset();
    updateTitleInput();
    updateStoryInput();
    clearDialog.close();
    renderRecord();
    byId('share-link').focus({ preventScroll: true });
    showToast(persistent ? '이 기기의 체험 기록을 지웠어요.' : '현재 화면의 체험 기록을 지웠어요.');
  });

  async function copyText(value, parent) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch { /* Try the local fallback when clipboard permission is denied. */ }
    }
    const temp = document.createElement('textarea');
    const active = document.activeElement;
    temp.value = value;
    temp.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;';
    parent.appendChild(temp);
    temp.select();
    temp.setSelectionRange(0, value.length);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } finally {
      temp.remove();
      active?.focus({ preventScroll: true });
    }
    return copied;
  }

  byId('copy-coupon').addEventListener('click', async () => {
    const copied = await copyText(record.code, couponDialog).catch(() => false);
    byId('coupon-feedback').textContent = copied ? '쿠폰 코드를 복사했어요.' : '표시된 쿠폰 코드를 길게 눌러 복사해주세요.';
  });
  byId('share-link').addEventListener('click', async () => {
    const address = new URL(location.href);
    address.hash = '';
    address.search = '';
    const copied = await copyText(address.href, document.body).catch(() => false);
    showToast(copied ? '사이트 주소를 복사했어요.' : '주소창에 표시된 주소를 복사해주세요.');
  });

  byId('save-coupon').addEventListener('click', async () => {
    if (!record) return;
    const code = record.code;
    const button = byId('save-coupon');
    button.disabled = true;
    try {
      await document.fonts.ready;
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1100;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f8f7f2';
      ctx.fillRect(0, 0, 900, 1100);
      ctx.fillStyle = '#004be1';
      ctx.fillRect(50, 55, 800, 900);
      ctx.fillStyle = '#fff';
      ctx.fillRect(102, 113, 225, 74);
      if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, 120, 124, 188, 51);
      else {
        ctx.fillStyle = '#004be1';
        ctx.font = '700 34px Pretendard, sans-serif';
        ctx.fillText('크린토피아', 124, 160);
      }
      ctx.fillStyle = '#eaf2ff';
      ctx.font = '500 30px Pretendard, sans-serif';
      ctx.fillText('아끼는 옷 이야기', 102, 298);
      ctx.fillStyle = '#fff';
      ctx.font = '600 63px Pretendard, sans-serif';
      ctx.fillText('다음 수거·배달', 102, 403);
      ctx.font = '750 89px Pretendard, sans-serif';
      ctx.fillText(benefit, 102, 523, 690);
      ctx.strokeStyle = '#b2cefb';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.moveTo(102, 650);
      ctx.lineTo(798, 650);
      ctx.stroke();
      ctx.font = '500 42px monospace';
      ctx.fillText(code, 102, 745);
      ctx.font = '500 30px Pretendard, sans-serif';
      ctx.fillText('발표 시연용 · 실제 사용 불가', 102, 814);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Image not available');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cleantopia-demo-coupon.png';
      couponDialog.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      byId('coupon-feedback').textContent = '쿠폰 이미지를 만들었어요. 다운로드 항목을 확인해주세요.';
    } catch {
      byId('coupon-feedback').textContent = '이미지를 만들 수 없어요. 쿠폰 화면을 캡처해 보관해주세요.';
    } finally {
      button.disabled = false;
    }
  });

  renderRecord();
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      const nextDelayBySection = new Map();
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const section = target.closest('section');
        const delay = nextDelayBySection.get(section) ?? 0;
        target.style.setProperty('--reveal-delay', delay + 'ms');
        target.classList.replace('reveal-pending', 'animate-in');
        nextDelayBySection.set(section, delay + 100);
        observer.unobserve(target);
      }
    }, { threshold: 0.04 });

    for (const element of document.querySelectorAll('.reveal')) {
      // Keep the first screen and any content above a direct section link visible.
      if (element.getBoundingClientRect().top < window.innerHeight - 24) continue;
      observer.observe(element);
      element.classList.add('reveal-pending');
    }
  }
})();
