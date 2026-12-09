// Cliente da Gemini Interactions API (v1) para análise reversa de edição fotográfica
(function (global) {
  const LG = (global.LumaGrade = global.LumaGrade || {});

  const API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1/interactions';

  const SYSTEM_INSTRUCTION = `Você é um colorista profissional sênior e especialista em Adobe Lightroom Classic / Camera Raw.
Sua tarefa é fazer engenharia reversa da edição de uma fotografia (ou comparar uma foto original com uma foto de referência editada) e retornar TODOS os parâmetros precisos para o usuário replicar o visual no Adobe Lightroom.

Diretrizes técnicas obrigatórias:
1. Analise cuidadosamente: balanço de branco (quente/frio, verde/magenta), faixa dinâmica (realces comprimidos, sombras abertas ou esmagadas, ponto preto levantado/matte), contraste tonal, presença (claridade/textura/desembaçar), desvios de matiz/saturação/luminância por canal HSL (especialmente verdes, azuis, laranjas/pele e amarelos), color grading (split toning em sombras, tons médios e realces), granulação, vinheta e calibração RGB.
2. Combine sua visão da imagem com os dados reais de telemetria de pixels/histograma fornecidos no prompt para calibrar com exatidão os valores numéricos.
3. Escalas exatas do Lightroom:
   - Temperatura (ajuste relativo): -100 (muito frio/azul) a +100 (muito quente/âmbar).
   - Matiz: -100 (verde) a +100 (magenta).
   - Exposição: -5.00 a +5.00 EV (normalmente entre -1.50 e +1.50).
   - Demais sliders básicos, HSL, calibração e vinheta: -100 a +100.
   - Curva de tons pontosRGB: 3 a 6 pontos ordenados por x crescente, começando em x=0 e terminando em x=255 (se houver efeito matte/fade, y em x=0 será > 0, ex.: 12 a 35).
   - Gradação de cores: matiz 0-360° (0=vermelho, 40=dourado/âmbar, 120=verde, 180=ciano, 215=azul cinematográfico, 280=roxo), saturação 0-100 (use valores realistas, geralmente 5-35 para looks naturais), luminância -100 a +100.
   - Nitidez: intensidade 0-150, raio 0.5-3.0, detalhe 0-100, máscara 0-100.
4. Responda SEMPRE em português do Brasil, de forma objetiva, prática e fiel ao vocabulário oficial do Adobe Lightroom em português.
5. Nunca invente efeitos extremos (como saturação -80 ou granulado 70) se a foto for limpa/natural; seja proporcional e realista.`;

  function extractTextFromInteraction(data) {
    if (typeof data?.output_text === 'string' && data.output_text.trim()) {
      return data.output_text.trim();
    }
    const steps = Array.isArray(data?.steps) ? data.steps : [];
    const texts = [];
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (step && step.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item && item.type === 'text' && typeof item.text === 'string') {
            texts.push(item.text);
          }
        }
        if (texts.length > 0) break;
      }
    }
    return texts.join('\n').trim();
  }

  function buildPromptText({ telemetryRef, telemetryOrig, hasOriginal, userGoal }) {
    const lines = [];
    if (hasOriginal) {
      lines.push(
        'MODO COMPARAÇÃO (ANTES → DEPOIS): A PRIMEIRA imagem é a foto ORIGINAL/CRUA do usuário, e a SEGUNDA imagem é a foto de REFERÊNCIA EDITADA.'
      );
      lines.push(
        'Calcule os ajustes exatos que o usuário deve aplicar no Lightroom na PRIMEIRA foto (original) para deixá-la com o mesmo estilo, cor, luz e contraste da SEGUNDA foto (referência).'
      );
    } else {
      lines.push(
        'MODO ENGENHARIA REVERSA (FOTO DE REFERÊNCIA): Analise profundamente a edição aplicada nesta imagem e gere a receita completa do Adobe Lightroom para replicar este estilo fotográfico.'
      );
    }

    if (userGoal && userGoal.trim()) {
      lines.push(`\nObservação / objetivo do usuário: "${userGoal.trim()}"`);
    }

    if (telemetryRef) {
      lines.push('\nTelemetria real de pixels da foto de REFERÊNCIA (calculada no canvas):');
      lines.push(JSON.stringify(telemetryRef, null, 2));
    }
    if (hasOriginal && telemetryOrig) {
      lines.push('\nTelemetria real de pixels da foto ORIGINAL do usuário:');
      lines.push(JSON.stringify(telemetryOrig, null, 2));
    }

    lines.push(
      '\nRetorne exclusivamente o JSON estruturado conforme o schema definido, em português do Brasil.'
    );
    return lines.join('\n');
  }

  LG.analyzePhotoWithGemini = async function analyzePhotoWithGemini({
    apiKey,
    model = 'gemini-4-neon',
    referenceImage,
    originalImage = null,
    telemetryRef = null,
    telemetryOrig = null,
    userGoal = '',
  }) {
    if (!apiKey || !apiKey.trim()) {
      throw new Error('Informe sua chave da Gemini API antes de analisar a foto.');
    }
    if (!referenceImage || !referenceImage.base64) {
      throw new Error('Envie uma foto de referência para iniciar a análise.');
    }

    const input = [
      {
        type: 'text',
        text: buildPromptText({
          telemetryRef,
          telemetryOrig,
          hasOriginal: Boolean(originalImage && originalImage.base64),
          userGoal,
        }),
      },
    ];

    if (originalImage && originalImage.base64) {
      input.push({
        type: 'image',
        data: originalImage.base64,
        mime_type: originalImage.mimeType || 'image/jpeg',
        resolution: 'high',
      });
    }

    input.push({
      type: 'image',
      data: referenceImage.base64,
      mime_type: referenceImage.mimeType || 'image/jpeg',
      resolution: 'high',
    });

    const payload = {
      model,
      system_instruction: SYSTEM_INSTRUCTION,
      input,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: LG.LIGHTROOM_RESPONSE_SCHEMA,
      },
      generation_config: {
        temperature: 0.25,
      },
      store: false,
    };

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      body: JSON.stringify(payload),
    });

    const rawBody = await response.text();
    let data;
    try {
      data = JSON.parse(rawBody);
    } catch {
      throw new Error(`Resposta inesperada da API (HTTP ${response.status}).`);
    }

    if (!response.ok) {
      const apiMsg =
        data?.error?.message ||
        data?.message ||
        `Erro HTTP ${response.status} ao chamar a Gemini API.`;
      throw new Error(apiMsg);
    }

    const text = extractTextFromInteraction(data);
    if (!text) {
      throw new Error('A Gemini API respondeu sem conteúdo textual. Tente novamente.');
    }

    try {
      const parsed = JSON.parse(text);
      return {
        recipe: parsed,
        usage: data?.usage || null,
        modelUsed: data?.model || model,
      };
    } catch (err) {
      // Fallback caso venha envolto em cercas markdown
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      return {
        recipe: parsed,
        usage: data?.usage || null,
        modelUsed: data?.model || model,
      };
    }
  };
})(window);
