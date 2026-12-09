// Lógica principal da interface LumaGrade AI
(function (global) {
  const LG = (global.LumaGrade = global.LumaGrade || {});

  const STORAGE_KEY_API = 'lumagrade_gemini_api_key';
  const STORAGE_KEY_HISTORY = 'lumagrade_history_v1';

  const state = {
    mode: 'single', // 'single' | 'compare'
    referencePhoto: null,
    originalPhoto: null,
    recipe: null,
    activeHslTab: 'matiz',
    onlyNonZero: false,
    apiKey: localStorage.getItem(STORAGE_KEY_API) || '',
    history: loadHistory(),
  };

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.history.slice(0, 12)));
    } catch {
      // Se exceder cota do localStorage, mantém apenas os 5 mais recentes
      try {
        localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.history.slice(0, 5)));
      } catch {
        // Ignora silenciosamente
      }
    }
    updateHistoryBadge();
  }

  // Referências DOM
  const $ = (id) => document.getElementById(id);

  const els = {
    modelSelect: $('modelSelect'),
    btnDemo: $('btnDemo'),
    btnDemoEmpty: $('btnDemoEmpty'),
    btnHistory: $('btnHistory'),
    historyCount: $('historyCount'),
    btnApiKey: $('btnApiKey'),
    apiStatusDot: $('apiStatusDot'),
    apiStatusLabel: $('apiStatusLabel'),

    modeSingle: $('modeSingle'),
    modeCompare: $('modeCompare'),
    uploadGrid: $('uploadGrid'),
    originalCard: $('originalCard'),
    originalDropzone: $('originalDropzone'),
    originalInput: $('originalInput'),
    originalEmpty: $('originalEmpty'),
    originalPreview: $('originalPreview'),
    clearOriginalBtn: $('clearOriginalBtn'),

    referenceDropzone: $('referenceDropzone'),
    referenceInput: $('referenceInput'),
    referenceEmpty: $('referenceEmpty'),
    referencePreview: $('referencePreview'),
    referenceSlotLabel: $('referenceSlotLabel'),
    referenceDims: $('referenceDims'),
    clearReferenceBtn: $('clearReferenceBtn'),

    telemetryPanel: $('telemetryPanel'),
    histogramCanvas: $('histogramCanvas'),
    matteBadge: $('matteBadge'),
    metricsRow: $('metricsRow'),
    paletteSwatches: $('paletteSwatches'),

    userGoalInput: $('userGoalInput'),
    btnAnalyze: $('btnAnalyze'),
    analyzeSpinner: $('analyzeSpinner'),
    analyzeBtnText: $('analyzeBtnText'),
    errorBanner: $('errorBanner'),

    emptyDevelop: $('emptyDevelop'),
    loadingDevelop: $('loadingDevelop'),
    loadingSubtext: $('loadingSubtext'),
    developResults: $('developResults'),

    presetName: $('presetName'),
    confidencePill: $('confidencePill'),
    presetSummary: $('presetSummary'),
    lightingChip: $('lightingChip'),
    profileChip: $('profileChip'),
    btnDownloadXmp: $('btnDownloadXmp'),
    btnCopyText: $('btnCopyText'),
    onlyNonZeroToggle: $('onlyNonZeroToggle'),

    progressText: $('progressText'),
    progressFill: $('progressFill'),

    secBasico: $('secBasico'),
    secCurva: $('secCurva'),
    hslTabs: $('hslTabs'),
    secHsl: $('secHsl'),
    secGradacao: $('secGradacao'),
    secDetalhes: $('secDetalhes'),
    secEfeitos: $('secEfeitos'),
    secCalibracao: $('secCalibracao'),
    secDicas: $('secDicas'),

    apiModal: $('apiModal'),
    apiKeyInput: $('apiKeyInput'),
    toggleKeyVis: $('toggleKeyVis'),
    closeApiModal: $('closeApiModal'),
    saveApiKeyBtn: $('saveApiKeyBtn'),
    clearApiKeyBtn: $('clearApiKeyBtn'),

    historyDrawer: $('historyDrawer'),
    historyList: $('historyList'),
    closeHistoryBtn: $('closeHistoryBtn'),
    clearHistoryBtn: $('clearHistoryBtn'),

    toast: $('toast'),
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2800);
  }

  function showError(msg) {
    if (!msg) {
      els.errorBanner.classList.add('hidden');
      els.errorBanner.textContent = '';
      return;
    }
    els.errorBanner.textContent = msg;
    els.errorBanner.classList.remove('hidden');
  }

  function updateApiStatusUI() {
    if (state.apiKey) {
      els.apiStatusDot.classList.add('connected');
      els.apiStatusLabel.textContent = 'API Key configurada';
    } else {
      els.apiStatusDot.classList.remove('connected');
      els.apiStatusLabel.textContent = 'Configurar API Key';
    }
  }

  function updateAnalyzeButton() {
    const ready =
      state.mode === 'compare'
        ? Boolean(state.referencePhoto && state.originalPhoto)
        : Boolean(state.referencePhoto);
    els.btnAnalyze.disabled = !ready;
  }

  function updateHistoryBadge() {
    els.historyCount.textContent = String(state.history.length);
  }

  function setMode(mode) {
    state.mode = mode;
    els.modeSingle.classList.toggle('active', mode === 'single');
    els.modeCompare.classList.toggle('active', mode === 'compare');
    els.uploadGrid.classList.toggle('compare-mode', mode === 'compare');
    els.originalCard.classList.toggle('hidden', mode !== 'compare');
    els.referenceSlotLabel.textContent =
      mode === 'compare' ? '2. Foto de referência (Editada)' : 'Foto editada (Referência)';
    updateAnalyzeButton();
  }

  // Upload e drag-and-drop
  async function handleFileSelect(file, target) {
    if (!file || !file.type.startsWith('image/')) {
      showError('Por favor, selecione um arquivo de imagem válido (JPG, PNG ou WEBP).');
      return;
    }
    showError('');
    try {
      const processed = await LG.processImageFile(file);
      if (target === 'original') {
        state.originalPhoto = processed;
        els.originalPreview.src = processed.previewUrl;
        els.originalPreview.classList.remove('hidden');
        els.originalEmpty.classList.add('hidden');
        els.clearOriginalBtn.classList.remove('hidden');
      } else {
        state.referencePhoto = processed;
        els.referencePreview.src = processed.previewUrl;
        els.referencePreview.classList.remove('hidden');
        els.referenceEmpty.classList.add('hidden');
        els.clearReferenceBtn.classList.remove('hidden');
        els.referenceDims.textContent = `${processed.width} × ${processed.height}px`;
        renderTelemetry(processed);
      }
      updateAnalyzeButton();
    } catch (err) {
      showError(err.message || 'Erro ao processar a imagem.');
    }
  }

  function clearPhoto(target) {
    if (target === 'original') {
      state.originalPhoto = null;
      els.originalInput.value = '';
      els.originalPreview.src = '';
      els.originalPreview.classList.add('hidden');
      els.originalEmpty.classList.remove('hidden');
      els.clearOriginalBtn.classList.add('hidden');
    } else {
      state.referencePhoto = null;
      els.referenceInput.value = '';
      els.referencePreview.src = '';
      els.referencePreview.classList.add('hidden');
      els.referenceEmpty.classList.remove('hidden');
      els.clearReferenceBtn.classList.add('hidden');
      els.referenceDims.textContent = '';
      els.telemetryPanel.classList.add('hidden');
    }
    updateAnalyzeButton();
  }

  function setupDropzone(zoneEl, inputEl, target) {
    zoneEl.addEventListener('click', () => inputEl.click());
    zoneEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    inputEl.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleFileSelect(e.target.files[0], target);
      }
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      zoneEl.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        zoneEl.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      zoneEl.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        zoneEl.classList.remove('drag-over');
      });
    });

    zoneEl.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFileSelect(file, target);
    });
  }

  function renderTelemetry(photo) {
    els.telemetryPanel.classList.remove('hidden');
    LG.drawHistogram(els.histogramCanvas, photo.histogram);

    const t = photo.telemetry;
    els.matteBadge.classList.toggle('hidden', !t.efeitoMatteDetectado);

    els.metricsRow.innerHTML = `
      <div class="metric-chip"><span>Luminância</span><strong>${t.luminanciaMedia0a255}/255</strong></div>
      <div class="metric-chip"><span>Contraste (σ)</span><strong>${t.contrasteDesvioPadrao}</strong></div>
      <div class="metric-chip"><span>Piso Preto</span><strong>${t.pisoPretoPercentil1}</strong></div>
      <div class="metric-chip"><span>Saturação</span><strong>${t.saturacaoMediaPct}%</strong></div>
    `;

    els.paletteSwatches.innerHTML = '';
    (photo.palette || []).forEach((swatch) => {
      const div = document.createElement('button');
      div.type = 'button';
      div.className = 'swatch';
      div.style.backgroundColor = swatch.hex;
      div.title = `Copiar ${swatch.hex}`;
      div.innerHTML = `<span>${swatch.hex.toUpperCase()}</span>`;
      div.addEventListener('click', () => {
        copyToClipboard(swatch.hex.toUpperCase(), `Cor ${swatch.hex.toUpperCase()} copiada!`);
      });
      els.paletteSwatches.appendChild(div);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Helpers de formatação e renderização dos controles Lightroom
  function formatVal(val, decimals = 0, unit = '', signed = true) {
    const n = Number(val) || 0;
    const absText = decimals > 0 ? n.toFixed(decimals) : Math.round(n).toString();
    const prefix = signed && n > 0 ? '+' : '';
    return `${prefix}${absText}${unit}`;
  }

  function createSliderRow({
    label,
    value,
    min = -100,
    max = 100,
    decimals = 0,
    unit = '',
    signed = true,
    trackClass = '',
    colorDot = '',
    fillColor = '#60a5fa',
  }) {
    const num = Number(value) || 0;
    if (state.onlyNonZero && Math.abs(num) < 0.001) {
      return '';
    }

    const clamped = Math.max(min, Math.min(max, num));
    const pct = ((clamped - min) / (max - min)) * 100;
    const isBipolar = min < 0 && max > 0;
    const zeroPct = isBipolar ? ((0 - min) / (max - min)) * 100 : 0;

    let fillStyle = '';
    if (!trackClass) {
      if (isBipolar) {
        const left = Math.min(zeroPct, pct);
        const width = Math.abs(pct - zeroPct);
        fillStyle = `left:${left}%;width:${width}%;background:${fillColor};`;
      } else {
        fillStyle = `left:0%;width:${pct}%;background:${fillColor};`;
      }
    }

    const valClass =
      Math.abs(num) < 0.001 ? 'is-zero' : num > 0 ? 'is-pos' : 'is-neg';

    const dotHtml = colorDot
      ? `<span class="color-dot" style="background:${colorDot}"></span>`
      : '';

    return `
      <div class="slider-row">
        <span class="slider-label">${dotHtml}${label}</span>
        <div class="slider-track ${trackClass}">
          ${isBipolar ? '<div class="slider-center-tick"></div>' : ''}
          ${fillStyle ? `<div class="slider-fill" style="${fillStyle}"></div>` : ''}
          <div class="slider-thumb" style="left:${pct}%"></div>
        </div>
        <span class="slider-val ${valClass}">${formatVal(num, decimals, unit, signed)}</span>
      </div>
    `;
  }

  function renderToneCurveSvg(points) {
    const sorted = Array.isArray(points) && points.length >= 2
      ? [...points].sort((a, b) => a.x - b.x)
      : [{ x: 0, y: 0 }, { x: 255, y: 255 }];

    const pad = 12;
    const size = 200;
    const mapX = (x) => pad + (x / 255) * size;
    const mapY = (y) => pad + size - (y / 255) * size;

    const mapped = sorted.map((p) => ({ x: mapX(p.x), y: mapY(p.y), ox: p.x, oy: p.y }));

    // Caminho suave Catmull-Rom para Bezier cúbico
    let pathD = `M ${mapped[0].x.toFixed(1)} ${mapped[0].y.toFixed(1)}`;
    for (let i = 0; i < mapped.length - 1; i++) {
      const p0 = mapped[Math.max(0, i - 1)];
      const p1 = mapped[i];
      const p2 = mapped[i + 1];
      const p3 = mapped[Math.min(mapped.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.max(pad, Math.min(pad + size, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.max(pad, Math.min(pad + size, p2.y - (p3.y - p1.y) / 6));

      pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }

    // Grade 4x4
    let gridLines = '';
    for (let i = 0; i <= 4; i++) {
      const pos = pad + (size / 4) * i;
      gridLines += `<line x1="${pos}" y1="${pad}" x2="${pos}" y2="${pad + size}" stroke="rgba(255,255,255,0.08)" stroke-width="1" />`;
      gridLines += `<line x1="${pad}" y1="${pos}" x2="${pad + size}" y2="${pos}" stroke="rgba(255,255,255,0.08)" stroke-width="1" />`;
    }

    const circles = mapped
      .map(
        (p) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="#3b82f6" stroke="#ffffff" stroke-width="1.6"><title>(${p.ox}, ${p.oy})</title></circle>`
      )
      .join('');

    return `
      <svg viewBox="0 0 ${size + pad * 2} ${size + pad * 2}" aria-label="Gráfico da Curva de Tons">
        ${gridLines}
        <line x1="${pad}" y1="${pad + size}" x2="${pad + size}" y2="${pad}" stroke="rgba(255,255,255,0.22)" stroke-dasharray="4 4" stroke-width="1" />
        <path d="${pathD}" fill="none" stroke="#eef2ff" stroke-width="2.2" stroke-linecap="round" />
        ${circles}
      </svg>
    `;
  }

  function renderColorWheel(title, data) {
    const hue = Number(data.matiz) || 0;
    const sat = Math.max(0, Math.min(100, Number(data.saturacao) || 0));
    const lum = Number(data.luminancia) || 0;

    // Posição polar dentro do círculo (raio máximo 42% para manter dentro da borda)
    const rad = ((hue - 90) * Math.PI) / 180;
    const dist = (sat / 100) * 42;
    const leftPct = 50 + Math.cos(rad) * dist;
    const topPct = 50 + Math.sin(rad) * dist;
    const dotBg = sat > 0 ? `hsl(${hue}, ${Math.max(45, sat)}%, 56%)` : '#9ca3af';

    return `
      <div class="wheel-card">
        <h4>${title}</h4>
        <div class="color-wheel">
          <div class="wheel-crosshair-h"></div>
          <div class="wheel-crosshair-v"></div>
          <div class="wheel-dot" style="left:${leftPct.toFixed(1)}%;top:${topPct.toFixed(1)}%;background:${dotBg}"></div>
        </div>
        <div class="wheel-readout">
          <div><span>Matiz</span><strong>${Math.round(hue)}°</strong></div>
          <div><span>Sat.</span><strong>${Math.round(sat)}</strong></div>
          <div><span>Lum.</span><strong>${formatVal(lum)}</strong></div>
        </div>
      </div>
    `;
  }

  function renderHslSection() {
    if (!state.recipe) return;
    const hsl = state.recipe.hsl;
    const tab = state.activeHslTab;

    const renderGroup = (key, title) => {
      const rows = LG.HSL_CHANNELS.map((ch) =>
        createSliderRow({
          label: ch.label,
          value: hsl[key][ch.key],
          colorDot: ch.color,
          fillColor: ch.color,
        })
      ).filter(Boolean);

      if (!rows.length) {
        return title
          ? `<div class="sub-group-title">${title}</div><p class="empty-filtered">Nenhum canal alterado neste grupo.</p>`
          : `<p class="empty-filtered">Nenhum canal alterado neste grupo.</p>`;
      }
      return (title ? `<div class="sub-group-title">${title}</div>` : '') + rows.join('');
    };

    if (tab === 'todos') {
      els.secHsl.innerHTML =
        renderGroup('matiz', 'Matiz (Hue)') +
        renderGroup('saturacao', 'Saturação') +
        renderGroup('luminancia', 'Luminância');
    } else {
      els.secHsl.innerHTML = renderGroup(tab, '');
    }
  }

  function renderRecipe(recipe, options = {}) {
    state.recipe = recipe;

    els.emptyDevelop.classList.add('hidden');
    els.loadingDevelop.classList.add('hidden');
    els.developResults.classList.remove('hidden');

    // Hero
    els.presetName.textContent = recipe.nomePreset || 'Preset Personalizado';
    els.confidencePill.textContent = `${recipe.confianca || 88}% precisão`;
    els.presetSummary.textContent = recipe.resumoEstilo || '';
    els.lightingChip.textContent = `☀ ${recipe.tipoIluminacao || 'Iluminação natural'}`;
    els.profileChip.textContent = `🎨 Perfil: ${recipe.perfilSugerido || 'Adobe Cor'}`;

    // 1. Básico
    const b = recipe.basico;
    const basicoHtml = [
      '<div class="sub-group-title">Equilíbrio de Branco</div>',
      createSliderRow({ label: 'Temperatura', value: b.temperatura, trackClass: 'grad-temp' }),
      createSliderRow({ label: 'Matiz', value: b.matiz, trackClass: 'grad-tint' }),
      '<div class="sub-group-title">Tom</div>',
      createSliderRow({ label: 'Exposição', value: b.exposicao, min: -5, max: 5, decimals: 2 }),
      createSliderRow({ label: 'Contraste', value: b.contraste }),
      createSliderRow({ label: 'Realces', value: b.realces }),
      createSliderRow({ label: 'Sombras', value: b.sombras }),
      createSliderRow({ label: 'Brancos', value: b.brancos }),
      createSliderRow({ label: 'Pretos', value: b.pretos }),
      '<div class="sub-group-title">Presença</div>',
      createSliderRow({ label: 'Textura', value: b.textura }),
      createSliderRow({ label: 'Claridade', value: b.claridade }),
      createSliderRow({ label: 'Desembaçar', value: b.desembacar }),
      createSliderRow({ label: 'Vibração', value: b.vibracao, trackClass: 'grad-sat' }),
      createSliderRow({ label: 'Saturação', value: b.saturacao, trackClass: 'grad-sat' }),
    ].join('');
    els.secBasico.innerHTML = basicoHtml;

    // 2. Curva de Tons
    const c = recipe.curvaDeTons;
    const ptsHtml = (c.pontosRGB || [])
      .map((p) => `<span class="point-badge">${p.x}, ${p.y}</span>`)
      .join('');
    els.secCurva.innerHTML = `
      <div class="curve-layout">
        <div class="curve-svg-wrap">${renderToneCurveSvg(c.pontosRGB)}</div>
        <div class="curve-info">
          <p class="curve-desc">${escapeHtml(c.descricao || '')}</p>
          <div class="sub-group-title">Pontos (Entrada, Saída)</div>
          <div class="curve-points-list">${ptsHtml}</div>
        </div>
      </div>
      <div class="sub-group-title">Curva Paramétrica (Regiões)</div>
      ${createSliderRow({ label: 'Realces', value: c.regioes.realces })}
      ${createSliderRow({ label: 'Luzes', value: c.regioes.luzes })}
      ${createSliderRow({ label: 'Escuros', value: c.regioes.escuros })}
      ${createSliderRow({ label: 'Sombras', value: c.regioes.sombras })}
    `;

    // 3. HSL
    renderHslSection();

    // 4. Gradação de Cores
    const g = recipe.gradacaoDeCores;
    els.secGradacao.innerHTML = `
      <div class="wheels-grid">
        ${renderColorWheel('Sombras', g.sombras)}
        ${renderColorWheel('Tons Médios', g.tonsMedios)}
        ${renderColorWheel('Realces', g.realces)}
      </div>
      <div class="sub-group-title">Mistura Global</div>
      ${createSliderRow({ label: 'Mesclagem', value: g.mesclagem, min: 0, max: 100, signed: false })}
      ${createSliderRow({ label: 'Equilíbrio', value: g.equilibrio })}
    `;

    // 5. Detalhes
    const d = recipe.detalhes;
    els.secDetalhes.innerHTML = `
      <div class="sub-group-title">Nitidez</div>
      ${createSliderRow({ label: 'Intensidade', value: d.nitidezIntensidade, min: 0, max: 150, signed: false })}
      ${createSliderRow({ label: 'Raio', value: d.nitidezRaio, min: 0.5, max: 3.0, decimals: 1, signed: false })}
      ${createSliderRow({ label: 'Detalhe', value: d.nitidezDetalhe, min: 0, max: 100, signed: false })}
      ${createSliderRow({ label: 'Máscara', value: d.nitidezMascara, min: 0, max: 100, signed: false })}
      <div class="sub-group-title">Redução de Ruído</div>
      ${createSliderRow({ label: 'Luminância', value: d.reducaoRuidoLuminancia, min: 0, max: 100, signed: false })}
      ${createSliderRow({ label: 'Cor', value: d.reducaoRuidoCor, min: 0, max: 100, signed: false })}
    `;

    // 6. Efeitos
    const e = recipe.efeitos;
    els.secEfeitos.innerHTML = `
      <div class="sub-group-title">Vinheta Pós-Corte</div>
      ${createSliderRow({ label: 'Intensidade', value: e.vinhetaIntensidade })}
      ${createSliderRow({ label: 'Ponto Médio', value: e.vinhetaPontoMedio, min: 0, max: 100, signed: false })}
      ${createSliderRow({ label: 'Difusão', value: e.vinhetaDifusao, min: 0, max: 100, signed: false })}
      <div class="sub-group-title">Granulado</div>
      ${createSliderRow({ label: 'Intensidade', value: e.granuladoIntensidade, min: 0, max: 100, signed: false })}
      ${createSliderRow({ label: 'Tamanho', value: e.granuladoTamanho, min: 0, max: 100, signed: false })}
      ${createSliderRow({ label: 'Aspereza', value: e.granuladoAspereza, min: 0, max: 100, signed: false })}
    `;

    // 7. Calibração
    const cal = recipe.calibracao;
    els.secCalibracao.innerHTML = `
      ${createSliderRow({ label: 'Matiz Sombras', value: cal.matizSombras, trackClass: 'grad-tint' })}
      <div class="sub-group-title">Primário Vermelho</div>
      ${createSliderRow({ label: 'Matiz', value: cal.vermelhoMatiz, colorDot: '#e84a4a', fillColor: '#e84a4a' })}
      ${createSliderRow({ label: 'Saturação', value: cal.vermelhoSaturacao, colorDot: '#e84a4a', fillColor: '#e84a4a' })}
      <div class="sub-group-title">Primário Verde</div>
      ${createSliderRow({ label: 'Matiz', value: cal.verdeMatiz, colorDot: '#58c460', fillColor: '#58c460' })}
      ${createSliderRow({ label: 'Saturação', value: cal.verdeSaturacao, colorDot: '#58c460', fillColor: '#58c460' })}
      <div class="sub-group-title">Primário Azul</div>
      ${createSliderRow({ label: 'Matiz', value: cal.azulMatiz, colorDot: '#4589f5', fillColor: '#4589f5' })}
      ${createSliderRow({ label: 'Saturação', value: cal.azulSaturacao, colorDot: '#4589f5', fillColor: '#4589f5' })}
    `;

    // Dicas e Máscaras
    const tips = Array.isArray(recipe.mascarasEDicas) ? recipe.mascarasEDicas : [];
    els.secDicas.innerHTML = `
      <ul class="tips-list">
        ${tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
      </ul>
    `;

    if (!options.preserveChecklist) {
      resetChecklist();
    }
  }

  function resetChecklist() {
    document.querySelectorAll('.section-done-cb').forEach((cb) => {
      cb.checked = false;
    });
    updateProgress();
  }

  function updateProgress() {
    const cbs = Array.from(document.querySelectorAll('.section-done-cb'));
    const checked = cbs.filter((cb) => cb.checked).length;
    els.progressText.textContent = `${checked} de ${cbs.length} seções aplicadas no Lightroom`;
    els.progressFill.style.width = `${Math.round((checked / Math.max(1, cbs.length)) * 100)}%`;
  }

  async function copyToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(successMsg);
    }
  }

  // Execução da análise via Gemini API
  async function runAnalysis() {
    showError('');
    if (!state.apiKey) {
      openApiModal();
      showToast('Cole sua chave da Gemini API para analisar fotos reais.');
      return;
    }
    if (!state.referencePhoto) {
      showError('Envie uma foto de referência primeiro.');
      return;
    }
    if (state.mode === 'compare' && !state.originalPhoto) {
      showError('No modo Comparar, envie também a sua foto original.');
      return;
    }

    const model = els.modelSelect.value;
    els.btnAnalyze.disabled = true;
    els.analyzeSpinner.classList.remove('hidden');
    els.analyzeBtnText.textContent = 'Analisando foto...';
    els.emptyDevelop.classList.add('hidden');
    els.developResults.classList.add('hidden');
    els.loadingDevelop.classList.remove('hidden');
    els.loadingSubtext.textContent = `Usando ${model} em alta resolução para decifrar curvas, HSL, gradação de cores e presença...`;

    try {
      const { recipe } = await LG.analyzePhotoWithGemini({
        apiKey: state.apiKey,
        model,
        referenceImage: state.referencePhoto,
        originalImage: state.mode === 'compare' ? state.originalPhoto : null,
        telemetryRef: state.referencePhoto.telemetry,
        telemetryOrig: state.mode === 'compare' ? state.originalPhoto?.telemetry : null,
        userGoal: els.userGoalInput.value,
      });

      renderRecipe(recipe);

      // Salvar no histórico
      state.history.unshift({
        id: Date.now(),
        createdAt: new Date().toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
        model,
        thumbnailUrl: state.referencePhoto.thumbnailUrl,
        recipe,
      });
      saveHistory();
      showToast(`Análise concluída: "${recipe.nomePreset}"`);
    } catch (err) {
      els.loadingDevelop.classList.add('hidden');
      if (state.recipe) {
        els.developResults.classList.remove('hidden');
      } else {
        els.emptyDevelop.classList.remove('hidden');
      }
      showError(err.message || 'Falha ao analisar a foto com a Gemini API.');
    } finally {
      els.analyzeSpinner.classList.add('hidden');
      els.analyzeBtnText.textContent = 'Analisar edição para Lightroom';
      updateAnalyzeButton();
    }
  }

  // Modo Demo (sem precisar de API Key)
  function loadDemoExample() {
    showError('');
    setMode('single');
    const demoPhoto = LG.createDemoPhotoData();
    state.referencePhoto = demoPhoto;
    els.referencePreview.src = demoPhoto.previewUrl;
    els.referencePreview.classList.remove('hidden');
    els.referenceEmpty.classList.add('hidden');
    els.clearReferenceBtn.classList.remove('hidden');
    els.referenceDims.textContent = `${demoPhoto.width} × ${demoPhoto.height}px (Demo)`;
    renderTelemetry(demoPhoto);
    renderRecipe(LG.DEMO_RESULT);
    updateAnalyzeButton();
    showToast('Exemplo carregado! Teste os sliders, a curva ou baixe o .XMP.');
  }

  // Modal API Key
  function openApiModal() {
    els.apiKeyInput.value = state.apiKey;
    els.apiKeyInput.type = 'password';
    els.toggleKeyVis.textContent = 'Mostrar';
    els.apiModal.classList.remove('hidden');
    setTimeout(() => els.apiKeyInput.focus(), 50);
  }

  function closeApiModal() {
    els.apiModal.classList.add('hidden');
  }

  // Histórico Drawer
  function renderHistoryDrawer() {
    if (!state.history.length) {
      els.historyList.innerHTML =
        '<div class="history-empty">Nenhuma análise salva ainda.<br/>Envie uma foto para começar!</div>';
      return;
    }
    els.historyList.innerHTML = '';
    state.history.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'history-item';
      card.innerHTML = `
        <img src="${item.thumbnailUrl}" alt="${escapeHtml(item.recipe.nomePreset)}" />
        <div class="history-meta">
          <strong>${escapeHtml(item.recipe.nomePreset)}</strong>
          <span>${escapeHtml(item.createdAt)} • ${escapeHtml(item.model)}</span>
          <span>Confiança: ${item.recipe.confianca || 90}%</span>
        </div>
      `;
      card.addEventListener('click', () => {
        renderRecipe(item.recipe);
        els.historyDrawer.classList.add('hidden');
        showToast(`Receita "${item.recipe.nomePreset}" restaurada.`);
      });
      els.historyList.appendChild(card);
    });
  }

  // Eventos
  function init() {
    updateApiStatusUI();
    updateHistoryBadge();
    updateAnalyzeButton();

    setupDropzone(els.referenceDropzone, els.referenceInput, 'reference');
    setupDropzone(els.originalDropzone, els.originalInput, 'original');

    els.clearReferenceBtn.addEventListener('click', () => clearPhoto('reference'));
    els.clearOriginalBtn.addEventListener('click', () => clearPhoto('original'));

    els.modeSingle.addEventListener('click', () => setMode('single'));
    els.modeCompare.addEventListener('click', () => setMode('compare'));

    els.btnAnalyze.addEventListener('click', runAnalysis);
    els.btnDemo.addEventListener('click', loadDemoExample);
    els.btnDemoEmpty.addEventListener('click', loadDemoExample);

    // Colar imagem com Ctrl+V
    document.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const target =
              state.mode === 'compare' && !state.originalPhoto ? 'original' : 'reference';
            handleFileSelect(file, target);
            showToast(
              target === 'original'
                ? 'Imagem colada como foto original!'
                : 'Imagem colada como foto de referência!'
            );
          }
          break;
        }
      }
    });

    // Abas HSL
    els.hslTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.hsl-tab');
      if (!btn) return;
      state.activeHslTab = btn.dataset.hsl;
      els.hslTabs.querySelectorAll('.hsl-tab').forEach((b) =>
        b.classList.toggle('active', b === btn)
      );
      renderHslSection();
    });

    // Filtro só valores alterados
    els.onlyNonZeroToggle.addEventListener('change', (e) => {
      state.onlyNonZero = e.target.checked;
      if (state.recipe) renderRecipe(state.recipe, { preserveChecklist: true });
    });

    // Checkboxes de progresso
    document.querySelectorAll('.section-done-cb').forEach((cb) => {
      cb.addEventListener('change', updateProgress);
    });

    // Exportações
    els.btnDownloadXmp.addEventListener('click', () => {
      if (!state.recipe) return;
      LG.downloadLightroomXMP(state.recipe);
      showToast('Preset .XMP baixado! Importe direto no Lightroom.');
    });

    els.btnCopyText.addEventListener('click', () => {
      if (!state.recipe) return;
      const text = LG.formatRecipeAsText(state.recipe);
      copyToClipboard(text, 'Receita completa copiada para a área de transferência!');
    });

    // Modal API Key
    els.btnApiKey.addEventListener('click', openApiModal);
    els.closeApiModal.addEventListener('click', closeApiModal);
    els.apiModal.addEventListener('click', (e) => {
      if (e.target === els.apiModal) closeApiModal();
    });

    els.toggleKeyVis.addEventListener('click', () => {
      const isHidden = els.apiKeyInput.type === 'password';
      els.apiKeyInput.type = isHidden ? 'text' : 'password';
      els.toggleKeyVis.textContent = isHidden ? 'Ocultar' : 'Mostrar';
    });

    els.saveApiKeyBtn.addEventListener('click', () => {
      const val = els.apiKeyInput.value.trim();
      if (!val) {
        showToast('Digite uma chave válida ou clique em Remover chave.');
        return;
      }
      state.apiKey = val;
      localStorage.setItem(STORAGE_KEY_API, val);
      updateApiStatusUI();
      closeApiModal();
      showToast('Chave da Gemini API salva localmente!');
    });

    els.clearApiKeyBtn.addEventListener('click', () => {
      state.apiKey = '';
      localStorage.removeItem(STORAGE_KEY_API);
      updateApiStatusUI();
      closeApiModal();
      showToast('Chave removida deste navegador.');
    });

    // Drawer Histórico
    els.btnHistory.addEventListener('click', () => {
      renderHistoryDrawer();
      els.historyDrawer.classList.remove('hidden');
    });
    els.closeHistoryBtn.addEventListener('click', () => els.historyDrawer.classList.add('hidden'));
    els.historyDrawer.addEventListener('click', (e) => {
      if (e.target === els.historyDrawer) els.historyDrawer.classList.add('hidden');
    });
    els.clearHistoryBtn.addEventListener('click', () => {
      state.history = [];
      saveHistory();
      renderHistoryDrawer();
      showToast('Histórico limpo.');
    });
  }

  init();
})(window);
