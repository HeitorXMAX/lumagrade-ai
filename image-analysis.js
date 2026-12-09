// Análise local de imagem via Canvas: redimensionamento, histograma RGB, telemetria tonal e paleta de cores
(function (global) {
  const LG = (global.LumaGrade = global.LumaGrade || {});

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        default:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return [h * 360, s * 100, l * 100];
  }

  function rgbToHex(r, g, b) {
    return (
      '#' +
      [r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
        .join('')
    );
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagem inválido ou não suportado pelo navegador.'));
        img.onload = () => resolve({ img, dataUrl: reader.result });
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  LG.processImageFile = async function processImageFile(file) {
    const { img } = await loadImageFromFile(file);
    const origWidth = img.naturalWidth;
    const origHeight = img.naturalHeight;

    // 1. Versão otimizada para enviar à Gemini API (até 1600px no maior lado)
    const maxApiDim = 1600;
    const scaleApi = Math.min(1, maxApiDim / Math.max(origWidth, origHeight));
    const apiW = Math.max(1, Math.round(origWidth * scaleApi));
    const apiH = Math.max(1, Math.round(origHeight * scaleApi));

    const apiCanvas = document.createElement('canvas');
    apiCanvas.width = apiW;
    apiCanvas.height = apiH;
    const apiCtx = apiCanvas.getContext('2d');
    apiCtx.drawImage(img, 0, 0, apiW, apiH);
    const jpegDataUrl = apiCanvas.toDataURL('image/jpeg', 0.9);
    const base64 = jpegDataUrl.split(',')[1];

    // 2. Miniatura leve para histórico local
    const thumbScale = Math.min(1, 320 / Math.max(origWidth, origHeight));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = Math.max(1, Math.round(origWidth * thumbScale));
    thumbCanvas.height = Math.max(1, Math.round(origHeight * thumbScale));
    thumbCanvas.getContext('2d').drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
    const thumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

    // 3. Análise de pixels em resolução controlada (~360px) para rapidez e precisão
    const sampleScale = Math.min(1, 360 / Math.max(origWidth, origHeight));
    const sW = Math.max(1, Math.round(origWidth * sampleScale));
    const sH = Math.max(1, Math.round(origHeight * sampleScale));
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = sW;
    sampleCanvas.height = sH;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, sW, sH);
    const { data } = sCtx.getImageData(0, 0, sW, sH);

    const histR = new Uint32Array(256);
    const histG = new Uint32Array(256);
    const histB = new Uint32Array(256);
    const histL = new Uint32Array(256);

    let totalPixels = 0;
    let sumLuma = 0;
    let sumLumaSq = 0;
    let sumSat = 0;

    let blacksCount = 0;
    let shadowsCount = 0;
    let midsCount = 0;
    let highsCount = 0;
    let whitesCount = 0;

    const toneCast = {
      sombras: { r: 0, g: 0, b: 0, n: 0 },
      tonsMedios: { r: 0, g: 0, b: 0, n: 0 },
      realces: { r: 0, g: 0, b: 0, n: 0 },
    };

    // Quantização de cor simples (buckets 16x16x16) para paleta dominante
    const colorBuckets = new Map();

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 128) continue;

      const luma = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      histR[r]++;
      histG[g]++;
      histB[b]++;
      histL[luma]++;

      totalPixels++;
      sumLuma += luma;
      sumLumaSq += luma * luma;

      const [, s] = rgbToHsl(r, g, b);
      sumSat += s;

      if (luma < 26) blacksCount++;
      else if (luma < 85) shadowsCount++;
      else if (luma < 170) midsCount++;
      else if (luma < 235) highsCount++;
      else whitesCount++;

      if (luma < 75) {
        toneCast.sombras.r += r;
        toneCast.sombras.g += g;
        toneCast.sombras.b += b;
        toneCast.sombras.n++;
      } else if (luma < 185) {
        toneCast.tonsMedios.r += r;
        toneCast.tonsMedios.g += g;
        toneCast.tonsMedios.b += b;
        toneCast.tonsMedios.n++;
      } else {
        toneCast.realces.r += r;
        toneCast.realces.g += g;
        toneCast.realces.b += b;
        toneCast.realces.n++;
      }

      const br = r >> 4;
      const bg = g >> 4;
      const bb = b >> 4;
      const key = (br << 8) | (bg << 4) | bb;
      const entry = colorBuckets.get(key);
      if (entry) {
        entry.r += r;
        entry.g += g;
        entry.b += b;
        entry.n++;
      } else {
        colorBuckets.set(key, { r, g, b, n: 1 });
      }
    }

    totalPixels = Math.max(1, totalPixels);

    // Percentis 1% e 99% de luminância (para detectar matte/fade e clipping)
    function getPercentile(hist, pct) {
      const target = totalPixels * pct;
      let acc = 0;
      for (let i = 0; i < 256; i++) {
        acc += hist[i];
        if (acc >= target) return i;
      }
      return 255;
    }

    const p1Luma = getPercentile(histL, 0.01);
    const p50Luma = getPercentile(histL, 0.5);
    const p99Luma = getPercentile(histL, 0.99);
    const meanLuma = sumLuma / totalPixels;
    const stdContrast = Math.sqrt(Math.max(0, sumLumaSq / totalPixels - meanLuma * meanLuma));
    const meanSat = sumSat / totalPixels;

    function formatCast(bucket) {
      if (!bucket.n) return { deltaR: 0, deltaG: 0, deltaB: 0, hex: '#808080' };
      const mr = bucket.r / bucket.n;
      const mg = bucket.g / bucket.n;
      const mb = bucket.b / bucket.n;
      const avg = (mr + mg + mb) / 3;
      return {
        deltaR: Math.round(mr - avg),
        deltaG: Math.round(mg - avg),
        deltaB: Math.round(mb - avg),
        hex: rgbToHex(mr, mg, mb),
      };
    }

    // Extrair 6 cores distintas da paleta
    const sortedBuckets = Array.from(colorBuckets.values()).sort((a, b) => b.n - a.n);
    const palette = [];
    for (const bucket of sortedBuckets) {
      const cr = bucket.r / bucket.n;
      const cg = bucket.g / bucket.n;
      const cb = bucket.b / bucket.n;
      const tooClose = palette.some((p) => {
        const dist = Math.hypot(p.r - cr, p.g - cg, p.b - cb);
        return dist < 44;
      });
      if (!tooClose) {
        palette.push({ r: cr, g: cg, b: cb, hex: rgbToHex(cr, cg, cb), pct: Math.round((bucket.n / totalPixels) * 100) });
      }
      if (palette.length >= 6) break;
    }

    const telemetry = {
      dimensoes: `${origWidth}x${origHeight}`,
      luminanciaMedia0a255: Math.round(meanLuma),
      medianaLuminancia: p50Luma,
      contrasteDesvioPadrao: Math.round(stdContrast),
      pisoPretoPercentil1: p1Luma,
      efeitoMatteDetectado: p1Luma >= 14,
      tetoBrancoPercentil99: p99Luma,
      saturacaoMediaPct: Math.round(meanSat),
      distribuicaoTonalPct: {
        pretos: Math.round((blacksCount / totalPixels) * 100),
        sombras: Math.round((shadowsCount / totalPixels) * 100),
        tonsMedios: Math.round((midsCount / totalPixels) * 100),
        realces: Math.round((highsCount / totalPixels) * 100),
        brancos: Math.round((whitesCount / totalPixels) * 100),
      },
      dominanciaCorPorFaixa: {
        sombras: formatCast(toneCast.sombras),
        tonsMedios: formatCast(toneCast.tonsMedios),
        realces: formatCast(toneCast.realces),
      },
      coresDominantesHex: palette.map((p) => p.hex),
    };

    return {
      fileName: file.name || 'foto.jpg',
      mimeType: 'image/jpeg',
      base64,
      previewUrl: jpegDataUrl,
      thumbnailUrl,
      width: origWidth,
      height: origHeight,
      histogram: { r: histR, g: histG, b: histB, l: histL },
      palette,
      telemetry,
    };
  };

  LG.drawHistogram = function drawHistogram(canvas, histogram) {
    if (!canvas || !histogram) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Fundo com grade sutil igual ao Lightroom
    ctx.fillStyle = '#18191d';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const x = Math.round((w / 5) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Encontrar pico ignorando extremos (0 e 255) para não achatar o gráfico quando há clipping
    let maxVal = 1;
    for (let i = 2; i < 254; i++) {
      const m = Math.max(histogram.r[i], histogram.g[i], histogram.b[i], histogram.l[i]);
      if (m > maxVal) maxVal = m;
    }

    function drawChannel(arr, fillStyle, strokeStyle) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * w;
        const norm = Math.min(1, arr[i] / maxVal);
        const y = h - norm * (h - 6);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.globalCompositeOperation = 'screen';
    drawChannel(histogram.r, 'rgba(235, 77, 75, 0.45)');
    drawChannel(histogram.g, 'rgba(106, 176, 76, 0.45)');
    drawChannel(histogram.b, 'rgba(72, 134, 245, 0.48)');
    ctx.globalCompositeOperation = 'source-over';
    drawChannel(histogram.l, 'rgba(230, 234, 242, 0.14)', 'rgba(235, 239, 248, 0.45)');
  };

  // Cria uma foto de demonstração procedural em canvas (pôr do sol cinematográfico) para o modo Demo
  LG.createDemoPhotoData = function createDemoPhotoData() {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');

    // Céu dourado -> azul petróleo
    const sky = ctx.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, '#1e3545');
    sky.addColorStop(0.45, '#59636e');
    sky.addColorStop(0.78, '#c7854b');
    sky.addColorStop(1, '#f0ba73');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 640);

    // Sol suave
    const sun = ctx.createRadialGradient(690, 310, 12, 690, 310, 230);
    sun.addColorStop(0, 'rgba(255, 239, 198, 0.95)');
    sun.addColorStop(0.35, 'rgba(244, 176, 98, 0.55)');
    sun.addColorStop(1, 'rgba(244, 176, 98, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 960, 640);

    // Montanhas em camadas
    ctx.fillStyle = '#2d3a42';
    ctx.beginPath();
    ctx.moveTo(0, 430);
    ctx.lineTo(180, 340);
    ctx.lineTo(360, 395);
    ctx.lineTo(540, 325);
    ctx.lineTo(760, 390);
    ctx.lineTo(960, 355);
    ctx.lineTo(960, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1b2228';
    ctx.beginPath();
    ctx.moveTo(0, 495);
    ctx.lineTo(240, 425);
    ctx.lineTo(480, 470);
    ctx.lineTo(720, 415);
    ctx.lineTo(960, 465);
    ctx.lineTo(960, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();

    // Vinheta sutil
    const vig = ctx.createRadialGradient(480, 320, 220, 480, 320, 600);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12,16,22,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 960, 640);

    const previewUrl = canvas.toDataURL('image/jpeg', 0.9);
    const { data } = ctx.getImageData(0, 0, 960, 640);
    const histR = new Uint32Array(256);
    const histG = new Uint32Array(256);
    const histB = new Uint32Array(256);
    const histL = new Uint32Array(256);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const l = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      histR[r]++;
      histG[g]++;
      histB[b]++;
      histL[l]++;
    }

    return {
      fileName: 'exemplo-cinema-golden.jpg',
      mimeType: 'image/jpeg',
      base64: previewUrl.split(',')[1],
      previewUrl,
      thumbnailUrl: previewUrl,
      width: 960,
      height: 640,
      histogram: { r: histR, g: histG, b: histB, l: histL },
      palette: [
        { hex: '#1b2228' },
        { hex: '#2d3a42' },
        { hex: '#59636e' },
        { hex: '#c7854b' },
        { hex: '#f0ba73' },
        { hex: '#ffefc6' },
      ],
      telemetry: {
        dimensoes: '960x640',
        luminanciaMedia0a255: 102,
        contrasteDesvioPadrao: 64,
        pisoPretoPercentil1: 22,
        efeitoMatteDetectado: true,
        tetoBrancoPercentil99: 241,
        saturacaoMediaPct: 36,
      },
    };
  };
})(window);
