(function () {
  'use strict';

  const LIKERT_SHORT = [
    { value: '5 (매우 그렇다)', score: '5', label: '매우\n그렇다' },
    { value: '4 (대체로 그렇다)', score: '4', label: '대체로\n그렇다' },
    { value: '3 (보통이다)', score: '3', label: '보통이다' },
    { value: '2 (별로 그렇지 않다)', score: '2', label: '별로\n그렇지않다' },
    { value: '1 (전혀 그렇지 않다)', score: '1', label: '전혀\n그렇지않다' }
  ];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initSurvey(roleKey) {
    const data = window.SURVEY_DATA;
    const formsCfg = (window.FORMS_CONFIG && window.FORMS_CONFIG.roles && window.FORMS_CONFIG.roles[roleKey]) || null;
    if (!data || !data.roles || !data.roles[roleKey]) {
      document.getElementById('app').innerHTML = '<div class="container"><p>설문 데이터를 불러올 수 없습니다.</p></div>';
      return;
    }

    const role = data.roles[roleKey];
    const meta = data.meta;
    const isConnected = Boolean(formsCfg && formsCfg.formResponseUrl && formsCfg.entries && formsCfg.entries.group);

    document.body.setAttribute('data-role', roleKey);
    document.title = role.formTitle;

    const totalRequired = 1 + role.sections.reduce((acc, s) => acc + s.questions.length, 0);
    const root = document.getElementById('app');

    let html = '';

    // 1. 상단 고정 진행률 바
    html += `
      <div class="sticky-bar">
        <div class="sticky-inner">
          <div class="sticky-top-row">
            <span class="sticky-title">${escapeHtml(meta.school)} · ${escapeHtml(role.label)}</span>
            <span class="sticky-stat" id="progressText">0 / ${totalRequired} 응답 (0%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="progressFill"></div>
          </div>
        </div>
      </div>
    `;

    html += '<div class="container">';

    // 2. 미리보기 모드 안내 (구글 폼 연동 전)
    if (!isConnected) {
      html += `
        <div class="demo-banner">
          <strong>⚙️ 미리보기(테스트) 모드입니다 — 구글 폼 연결 전 화면</strong>
          모든 문항과 [2026 우리 학교 추진 내용] 마우스·터치 툴팁을 지금 바로 테스트해 보실 수 있습니다.<br/>
          실제 응답 수집을 시작하려면 스프레드시트에서 <code>구글폼_통합생성기_Code.gs</code> 실행 후 생성된 <code>config.js</code>를 덮어쓰기해 주세요.
        </div>
      `;
    }

    // 3. 히어로 카드
    html += `
      <header class="hero">
        <div class="hero-badges">
          <span class="badge">🏫 ${escapeHtml(meta.school)}</span>
          <span class="badge">✨ ${escapeHtml(role.badge)}</span>
        </div>
        <h1>${escapeHtml(meta.year)} 학교교육과정<br/>편성·운영 평가 설문 (${escapeHtml(role.label)})</h1>
        <p>${escapeHtml(role.intro)}</p>
        <div class="hero-meta">
          <span>📅 실시 기간: ${escapeHtml(meta.period)}</span>
          <span>⏱️ 예상 소요: 약 3~4분 (객관식 23문항 + 서술형 1문항)</span>
          <span>🔒 완전 무기명</span>
        </div>
      </header>
    `;

    // 4. 툴팁 안내 + 전체 펼치기 토글 바
    html += `
      <div class="helper-bar">
        <div class="helper-text">
          <span class="tip-dot">💡</span>
          <span>각 문항의 <strong>[2026 우리 학교 추진 내용 보기]</strong>에 마우스를 올리거나 손가락으로 누르면 올해 진행된 행사·가정통신문 내역을 볼 수 있습니다.</span>
        </div>
        <button type="button" class="btn-toggle-all" id="toggleAllEvidenceBtn" data-expanded="false">
          모든 추진 내용 한 번에 펼치기 ▾
        </button>
      </div>
    `;

    // 5. 설문 폼 본문
    html += '<form id="surveyForm" novalidate>';

    // 5-1. 기본 구분 문항 (학년/소속)
    const gq = role.groupQuestion;
    html += `
      <section class="q-card" data-qid="group">
        <p class="q-text"><span class="q-num">기본.</span> ${escapeHtml(gq.title)}<span class="q-req">*</span></p>
        <p class="q-help">${escapeHtml(gq.help)}</p>
        <div class="option-grid">
          ${gq.options.map((opt, i) => `
            <label class="option-btn">
              <input type="radio" name="group" value="${escapeHtml(opt)}" required />
              <span class="option-face">${escapeHtml(opt)}</span>
            </label>
          `).join('')}
        </div>
      </section>
    `;

    // 5-2. 영역별 23문항
    role.sections.forEach(function (sec) {
      html += `
        <div class="section-header">
          <span class="section-code">${escapeHtml(sec.code)}</span>
          <div>
            <h2 class="section-title">${escapeHtml(sec.name)}</h2>
            <p class="section-desc">${escapeHtml(sec.desc)}</p>
          </div>
        </div>
      `;

      sec.questions.forEach(function (q) {
        const qName = 'q' + q.no;
        const ev = q.evidence;
        html += `
          <article class="q-card" data-qid="${qName}">
            <div class="q-top">
              <p class="q-text"><span class="q-num">${q.no}.</span> ${escapeHtml(q.text)}<span class="q-req">*</span></p>
            </div>

            <div class="evidence-wrap" data-evidence-wrap>
              <button type="button" class="evidence-trigger" aria-expanded="false">
                <span>💡 2026 우리 학교 추진 내용 보기</span>
                <span class="chev">▾</span>
              </button>
              <div class="evidence-popover" role="region" aria-label="2026 추진 실적 안내">
                <p class="ev-summary">📌 ${escapeHtml(ev.summary)}</p>
                <ul class="ev-list">
                  ${ev.items.map(it => `<li>${escapeHtml(it)}</li>`).join('')}
                </ul>
                <span class="ev-channel">📢 안내·근거: ${escapeHtml(ev.channel)}</span>
              </div>
            </div>

            <div class="likert-grid" role="radiogroup" aria-label="${escapeHtml(q.text)}">
              ${LIKERT_SHORT.map(opt => `
                <label class="likert-btn">
                  <input type="radio" name="${qName}" value="${escapeHtml(opt.value)}" required />
                  <span class="likert-face">
                    <span class="likert-score">${opt.score}</span>
                    <span class="likert-label">${opt.label.replace('\n', '<br/>')}</span>
                  </span>
                </label>
              `).join('')}
            </div>
          </article>
        `;
      });
    });

    // 5-3. 서술형 문항
    const oq = role.openQuestion;
    html += `
      <div class="section-header">
        <span class="section-code">✎</span>
        <div>
          <h2 class="section-title">우수사례 및 개선 사항</h2>
          <p class="section-desc">선택 입력 · 2027학년도 학교교육계획 수립에 직접 반영됩니다.</p>
        </div>
      </div>
      <article class="q-card" data-qid="open">
        <p class="q-text"><span class="q-num">24.</span> ${escapeHtml(oq.title)}</p>
        <p class="q-help">${escapeHtml(oq.help)}</p>
        <textarea class="open-textarea" id="openText" name="open" placeholder="좋았던 교육활동이나 내년에 개선되었으면 하는 점을 편하게 적어 주세요. (선택 사항)"></textarea>
      </article>
    `;

    // 5-4. 제출 버튼
    html += `
      <div class="submit-area">
        <div class="error-msg" id="errorMsg"></div>
        <button type="submit" class="btn-submit" id="submitBtn">
          ${isConnected ? '설문 응답 제출하기' : '설문 제출 미리보기 (테스트)'}
        </button>
        <p class="footer-note">
          마산내서여자고등학교 교육과정부 · 본 응답은 무기명으로 Google 설문 서버에 안전하게 저장됩니다.
        </p>
      </div>
    `;

    html += '</form>';

    // 6. 완료 카드
    html += `
      <section class="done-card" id="doneCard">
        <div class="done-icon">✓</div>
        <h2>설문 응답이 완료되었습니다!</h2>
        <p id="doneDesc">
          바쁘신 가운데 소중한 의견을 나누어 주셔서 진심으로 감사드립니다.<br/>
          제출해 주신 내용은 2027학년도 마산내서여자고등학교 학교교육과정 편성·운영 개선을 위한 소중한 자료로 활용하겠습니다.
        </p>
        <span class="done-meta">${escapeHtml(meta.school)} · ${escapeHtml(role.label)} 제출 완료</span>
      </section>
    `;

    html += '</div>'; // .container

    // 숨겨진 구글 폼 POST용 iframe
    html += '<iframe name="gf_hidden_iframe" id="gfHiddenIframe" style="display:none;" title="submit frame"></iframe>';

    root.innerHTML = html;

    // -----------------------------------------------------------------------
    // 인터랙션 바인딩
    // -----------------------------------------------------------------------
    const formEl = document.getElementById('surveyForm');
    const progressText = document.getElementById('progressText');
    const progressFill = document.getElementById('progressFill');
    const errorMsg = document.getElementById('errorMsg');
    const submitBtn = document.getElementById('submitBtn');
    const doneCard = document.getElementById('doneCard');

    // A. 마우스 오버(PC) + 손가락 터치/클릭(모바일/PC 고정) 툴팁
    const supportsHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const wraps = Array.from(document.querySelectorAll('[data-evidence-wrap]'));

    wraps.forEach(function (wrap) {
      const btn = wrap.querySelector('.evidence-trigger');
      let hoverTimer = null;

      // 클릭/터치 시 열림 고정 토글
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        const isOpen = wrap.classList.toggle('open');
        wrap.classList.remove('hover-open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      // PC 마우스 호버 시 자동 미리보기 펼침
      if (supportsHover) {
        wrap.addEventListener('mouseenter', function () {
          clearTimeout(hoverTimer);
          if (!wrap.classList.contains('open')) {
            wrap.classList.add('hover-open');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
        wrap.addEventListener('mouseleave', function () {
          hoverTimer = setTimeout(function () {
            wrap.classList.remove('hover-open');
            if (!wrap.classList.contains('open')) {
              btn.setAttribute('aria-expanded', 'false');
            }
          }, 160);
        });
      }
    });

    // B. 전체 추진 내용 펼치기 / 접기
    const toggleAllBtn = document.getElementById('toggleAllEvidenceBtn');
    toggleAllBtn.addEventListener('click', function () {
      const expand = toggleAllBtn.getAttribute('data-expanded') !== 'true';
      wraps.forEach(function (wrap) {
        wrap.classList.toggle('open', expand);
        wrap.classList.remove('hover-open');
        wrap.querySelector('.evidence-trigger').setAttribute('aria-expanded', expand ? 'true' : 'false');
      });
      toggleAllBtn.setAttribute('data-expanded', expand ? 'true' : 'false');
      toggleAllBtn.textContent = expand ? '모든 추진 내용 한 번에 접기 ▴' : '모든 추진 내용 한 번에 펼치기 ▾';
    });

    // C. 응답 진행률 업데이트
    function updateProgress() {
      const requiredNames = ['group'];
      role.sections.forEach(s => s.questions.forEach(q => requiredNames.push('q' + q.no)));

      let answered = 0;
      requiredNames.forEach(function (name) {
        const checked = formEl.querySelector('input[name="' + name + '"]:checked');
        const card = formEl.querySelector('.q-card[data-qid="' + name + '"]');
        if (checked) {
          answered++;
          if (card) {
            card.classList.add('answered');
            card.classList.remove('error-highlight');
          }
        }
      });

      const pct = Math.round((answered / totalRequired) * 100);
      progressText.textContent = answered + ' / ' + totalRequired + ' 응답 (' + pct + '%)';
      progressFill.style.width = pct + '%';
    }

    formEl.addEventListener('change', function () {
      errorMsg.classList.remove('visible');
      updateProgress();
    });

    // D. 제출 처리 (구글 폼 공식 formResponse 직결 POST)
    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      errorMsg.classList.remove('visible');

      const requiredNames = ['group'];
      role.sections.forEach(s => s.questions.forEach(q => requiredNames.push('q' + q.no)));

      let firstMissing = null;
      let missingCount = 0;
      const values = {};

      requiredNames.forEach(function (name) {
        const checked = formEl.querySelector('input[name="' + name + '"]:checked');
        const card = formEl.querySelector('.q-card[data-qid="' + name + '"]');
        if (!checked) {
          missingCount++;
          if (!firstMissing) firstMissing = card;
          if (card) card.classList.add('error-highlight');
        } else {
          values[name] = checked.value;
        }
      });

      if (missingCount > 0) {
        errorMsg.textContent = '아직 응답하지 않은 필수 문항이 ' + missingCount + '개 있습니다. 표시된 문항을 선택해 주세요.';
        errorMsg.classList.add('visible');
        if (firstMissing) {
          firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      values.open = (document.getElementById('openText').value || '').trim();
      submitBtn.disabled = true;
      submitBtn.textContent = '응답을 안전하게 저장하는 중...';

      if (!isConnected) {
        setTimeout(function () {
          formEl.style.display = 'none';
          document.querySelector('.helper-bar').style.display = 'none';
          document.getElementById('doneDesc').innerHTML =
            '<strong>[미리보기 모드 테스트 완료]</strong><br/>' +
            '실제 구글 폼 연동(<code>config.js</code>)을 완료하면 이 응답이 즉시 Google 설문 및 통합 스프레드시트에 자동 기록됩니다.';
          doneCard.classList.add('visible');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 450);
        return;
      }

      // 실제 구글 폼 formResponse로 hidden iframe POST (CORS·Apps Script 동시접속 한도 0%)
      const postForm = document.createElement('form');
      postForm.method = 'POST';
      postForm.action = formsCfg.formResponseUrl;
      postForm.target = 'gf_hidden_iframe';
      postForm.acceptCharset = 'UTF-8';
      postForm.style.display = 'none';

      function addField(entryKey, val) {
        if (!entryKey) return;
        const inp = document.createElement('input');
        inp.type = 'hidden';
        inp.name = entryKey;
        inp.value = val;
        postForm.appendChild(inp);
      }

      addField(formsCfg.entries.group, values.group);
      Object.keys(formsCfg.entries.questions || {}).forEach(function (qKey) {
        if (values[qKey]) {
          addField(formsCfg.entries.questions[qKey], values[qKey]);
        }
      });
      if (values.open && formsCfg.entries.open) {
        addField(formsCfg.entries.open, values.open);
      }

      const iframe = document.getElementById('gfHiddenIframe');
      let finished = false;
      function finishSubmit() {
        if (finished) return;
        finished = true;
        if (postForm.parentNode) postForm.parentNode.removeChild(postForm);
        formEl.style.display = 'none';
        document.querySelector('.helper-bar').style.display = 'none';
        doneCard.classList.add('visible');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      iframe.onload = finishSubmit;
      document.body.appendChild(postForm);
      postForm.submit();
      // 모바일 인앱 브라우저에서 cross-origin iframe onload가 지연될 경우 대비 안전 타임아웃
      setTimeout(finishSubmit, 2200);
    });
  }

  window.initCurriculumSurvey = initSurvey;
})();
