// Schema estruturado para a Gemini Interactions API (v1) e metadados dos controles do Lightroom
(function (global) {
  const LG = (global.LumaGrade = global.LumaGrade || {});

  const hslColorSchema = {
    type: 'object',
    properties: {
      vermelho: { type: 'integer', minimum: -100, maximum: 100 },
      laranja: { type: 'integer', minimum: -100, maximum: 100 },
      amarelo: { type: 'integer', minimum: -100, maximum: 100 },
      verde: { type: 'integer', minimum: -100, maximum: 100 },
      aguaMarinha: { type: 'integer', minimum: -100, maximum: 100 },
      azul: { type: 'integer', minimum: -100, maximum: 100 },
      roxo: { type: 'integer', minimum: -100, maximum: 100 },
      magenta: { type: 'integer', minimum: -100, maximum: 100 },
    },
    required: ['vermelho', 'laranja', 'amarelo', 'verde', 'aguaMarinha', 'azul', 'roxo', 'magenta'],
  };

  const colorWheelSchema = {
    type: 'object',
    properties: {
      matiz: { type: 'integer', minimum: 0, maximum: 360, description: 'Ângulo da cor (0-360°)' },
      saturacao: { type: 'integer', minimum: 0, maximum: 100, description: 'Intensidade da cor (0-100)' },
      luminancia: { type: 'integer', minimum: -100, maximum: 100, description: 'Brilho dessa faixa (-100 a +100)' },
    },
    required: ['matiz', 'saturacao', 'luminancia'],
  };

  LG.LIGHTROOM_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
      nomePreset: {
        type: 'string',
        description: 'Nome curto e descritivo para o estilo da edição (ex.: Moody Quente Cinematográfico)',
      },
      resumoEstilo: {
        type: 'string',
        description: 'Explicação clara em português do Brasil sobre o visual geral, paleta, contraste e clima da edição.',
      },
      tipoIluminacao: {
        type: 'string',
        description: 'Descrição breve da iluminação identificada na foto (ex.: Golden hour lateral suave).',
      },
      confianca: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        description: 'Nível de confiança estimado (1 a 100) da engenharia reversa.',
      },
      perfilSugerido: {
        type: 'string',
        description: 'Perfil de câmera sugerido no Lightroom (ex.: Adobe Cor, Adobe Neutro, Adobe Retrato, Adobe Paisagem, Adobe Vívido).',
      },
      basico: {
        type: 'object',
        properties: {
          temperatura: { type: 'integer', minimum: -100, maximum: 100, description: 'Ajuste relativo de Temperatura (-100 frio a +100 quente)' },
          matiz: { type: 'integer', minimum: -100, maximum: 100, description: 'Ajuste relativo de Matiz (-100 verde a +100 magenta)' },
          exposicao: { type: 'number', minimum: -5, maximum: 5, description: 'Exposição em EV (-5.00 a +5.00, use 2 casas decimais)' },
          contraste: { type: 'integer', minimum: -100, maximum: 100 },
          realces: { type: 'integer', minimum: -100, maximum: 100 },
          sombras: { type: 'integer', minimum: -100, maximum: 100 },
          brancos: { type: 'integer', minimum: -100, maximum: 100 },
          pretos: { type: 'integer', minimum: -100, maximum: 100 },
          textura: { type: 'integer', minimum: -100, maximum: 100 },
          claridade: { type: 'integer', minimum: -100, maximum: 100 },
          desembacar: { type: 'integer', minimum: -100, maximum: 100 },
          vibracao: { type: 'integer', minimum: -100, maximum: 100 },
          saturacao: { type: 'integer', minimum: -100, maximum: 100 },
        },
        required: [
          'temperatura', 'matiz', 'exposicao', 'contraste',
          'realces', 'sombras', 'brancos', 'pretos',
          'textura', 'claridade', 'desembacar', 'vibracao', 'saturacao',
        ],
      },
      curvaDeTons: {
        type: 'object',
        properties: {
          descricao: {
            type: 'string',
            description: 'Explicação prática de como moldar a Curva de Tons no Lightroom (ex.: curva em S suave com pretos levantados para efeito matte).',
          },
          pontosRGB: {
            type: 'array',
            description: 'Lista ordenada de 3 a 6 pontos [x, y] de 0 a 255 representando a curva RGB composta.',
            items: {
              type: 'object',
              properties: {
                x: { type: 'integer', minimum: 0, maximum: 255 },
                y: { type: 'integer', minimum: 0, maximum: 255 },
              },
              required: ['x', 'y'],
            },
          },
          regioes: {
            type: 'object',
            properties: {
              realces: { type: 'integer', minimum: -100, maximum: 100 },
              luzes: { type: 'integer', minimum: -100, maximum: 100 },
              escuros: { type: 'integer', minimum: -100, maximum: 100 },
              sombras: { type: 'integer', minimum: -100, maximum: 100 },
            },
            required: ['realces', 'luzes', 'escuros', 'sombras'],
          },
        },
        required: ['descricao', 'pontosRGB', 'regioes'],
      },
      hsl: {
        type: 'object',
        properties: {
          matiz: hslColorSchema,
          saturacao: hslColorSchema,
          luminancia: hslColorSchema,
        },
        required: ['matiz', 'saturacao', 'luminancia'],
      },
      gradacaoDeCores: {
        type: 'object',
        properties: {
          sombras: colorWheelSchema,
          tonsMedios: colorWheelSchema,
          realces: colorWheelSchema,
          mesclagem: { type: 'integer', minimum: 0, maximum: 100 },
          equilibrio: { type: 'integer', minimum: -100, maximum: 100 },
        },
        required: ['sombras', 'tonsMedios', 'realces', 'mesclagem', 'equilibrio'],
      },
      detalhes: {
        type: 'object',
        properties: {
          nitidezIntensidade: { type: 'integer', minimum: 0, maximum: 150 },
          nitidezRaio: { type: 'number', minimum: 0.5, maximum: 3.0 },
          nitidezDetalhe: { type: 'integer', minimum: 0, maximum: 100 },
          nitidezMascara: { type: 'integer', minimum: 0, maximum: 100 },
          reducaoRuidoLuminancia: { type: 'integer', minimum: 0, maximum: 100 },
          reducaoRuidoCor: { type: 'integer', minimum: 0, maximum: 100 },
        },
        required: [
          'nitidezIntensidade', 'nitidezRaio', 'nitidezDetalhe',
          'nitidezMascara', 'reducaoRuidoLuminancia', 'reducaoRuidoCor',
        ],
      },
      efeitos: {
        type: 'object',
        properties: {
          vinhetaIntensidade: { type: 'integer', minimum: -100, maximum: 100 },
          vinhetaPontoMedio: { type: 'integer', minimum: 0, maximum: 100 },
          vinhetaDifusao: { type: 'integer', minimum: 0, maximum: 100 },
          granuladoIntensidade: { type: 'integer', minimum: 0, maximum: 100 },
          granuladoTamanho: { type: 'integer', minimum: 0, maximum: 100 },
          granuladoAspereza: { type: 'integer', minimum: 0, maximum: 100 },
        },
        required: [
          'vinhetaIntensidade', 'vinhetaPontoMedio', 'vinhetaDifusao',
          'granuladoIntensidade', 'granuladoTamanho', 'granuladoAspereza',
        ],
      },
      calibracao: {
        type: 'object',
        properties: {
          matizSombras: { type: 'integer', minimum: -100, maximum: 100 },
          vermelhoMatiz: { type: 'integer', minimum: -100, maximum: 100 },
          vermelhoSaturacao: { type: 'integer', minimum: -100, maximum: 100 },
          verdeMatiz: { type: 'integer', minimum: -100, maximum: 100 },
          verdeSaturacao: { type: 'integer', minimum: -100, maximum: 100 },
          azulMatiz: { type: 'integer', minimum: -100, maximum: 100 },
          azulSaturacao: { type: 'integer', minimum: -100, maximum: 100 },
        },
        required: [
          'matizSombras', 'vermelhoMatiz', 'vermelhoSaturacao',
          'verdeMatiz', 'verdeSaturacao', 'azulMatiz', 'azulSaturacao',
        ],
      },
      mascarasEDicas: {
        type: 'array',
        description: 'De 3 a 6 passos práticos e dicas de máscaras locais (céu, assunto, pele, luz) para finalizar no Lightroom.',
        items: { type: 'string' },
      },
    },
    required: [
      'nomePreset', 'resumoEstilo', 'tipoIluminacao', 'confianca', 'perfilSugerido',
      'basico', 'curvaDeTons', 'hsl', 'gradacaoDeCores', 'detalhes', 'efeitos',
      'calibracao', 'mascarasEDicas',
    ],
  };

  LG.HSL_CHANNELS = [
    { key: 'vermelho', label: 'Vermelho', color: '#e84a4a', xmp: 'Red' },
    { key: 'laranja', label: 'Laranja', color: '#f28b30', xmp: 'Orange' },
    { key: 'amarelo', label: 'Amarelo', color: '#f2d03b', xmp: 'Yellow' },
    { key: 'verde', label: 'Verde', color: '#58c460', xmp: 'Green' },
    { key: 'aguaMarinha', label: 'Água-marinha', color: '#39c6c0', xmp: 'Aqua' },
    { key: 'azul', label: 'Azul', color: '#4589f5', xmp: 'Blue' },
    { key: 'roxo', label: 'Roxo', color: '#9c62f7', xmp: 'Purple' },
    { key: 'magenta', label: 'Magenta', color: '#e856a8', xmp: 'Magenta' },
  ];

  LG.DEMO_RESULT = {
    nomePreset: 'Cinema Golden Matte',
    resumoEstilo:
      'Visual cinematográfico quente com sombras suavemente esverdeadas/azuladas (split toning sutil), pretos levemente levantados na curva de tons para acabamento fosco (matte) e realces dourados suaves que preservam textura de pele.',
    tipoIluminacao: 'Luz natural dourada de fim de tarde com contraluz suave',
    confianca: 92,
    perfilSugerido: 'Adobe Cor (ou Adobe Retrato para tons de pele)',
    basico: {
      temperatura: 14,
      matiz: 4,
      exposicao: 0.25,
      contraste: 18,
      realces: -42,
      sombras: 34,
      brancos: -12,
      pretos: -18,
      textura: 8,
      claridade: -10,
      desembacar: 6,
      vibracao: 16,
      saturacao: -8,
    },
    curvaDeTons: {
      descricao:
        'Curva em S cinematográfica: levante o ponto de pretos para y=18 (efeito filme fosco), baixe levemente as sombras (64→56), eleve os tons médios (128→136) e segure suavemente os brancos (255→244).',
      pontosRGB: [
        { x: 0, y: 18 },
        { x: 64, y: 56 },
        { x: 128, y: 136 },
        { x: 196, y: 204 },
        { x: 255, y: 244 },
      ],
      regioes: {
        realces: -12,
        luzes: 10,
        escuros: -14,
        sombras: 8,
      },
    },
    hsl: {
      matiz: {
        vermelho: 8,
        laranja: -4,
        amarelo: -22,
        verde: -34,
        aguaMarinha: -15,
        azul: -18,
        roxo: 0,
        magenta: -6,
      },
      saturacao: {
        vermelho: -8,
        laranja: 10,
        amarelo: -24,
        verde: -42,
        aguaMarinha: -20,
        azul: -28,
        roxo: -30,
        magenta: -25,
      },
      luminancia: {
        vermelho: -6,
        laranja: 14,
        amarelo: 6,
        verde: -16,
        aguaMarinha: -8,
        azul: -18,
        roxo: -10,
        magenta: -5,
      },
    },
    gradacaoDeCores: {
      sombras: { matiz: 208, saturacao: 16, luminancia: -8 },
      tonsMedios: { matiz: 38, saturacao: 10, luminancia: 4 },
      realces: { matiz: 44, saturacao: 18, luminancia: 6 },
      mesclagem: 62,
      equilibrio: 12,
    },
    detalhes: {
      nitidezIntensidade: 42,
      nitidezRaio: 1.1,
      nitidezDetalhe: 28,
      nitidezMascara: 55,
      reducaoRuidoLuminancia: 14,
      reducaoRuidoCor: 25,
    },
    efeitos: {
      vinhetaIntensidade: -16,
      vinhetaPontoMedio: 42,
      vinhetaDifusao: 68,
      granuladoIntensidade: 18,
      granuladoTamanho: 28,
      granuladoAspereza: 45,
    },
    calibracao: {
      matizSombras: -4,
      vermelhoMatiz: 12,
      vermelhoSaturacao: 8,
      verdeMatiz: 16,
      verdeSaturacao: -10,
      azulMatiz: -20,
      azulSaturacao: 14,
    },
    mascarasEDicas: [
      'Aplique um Gradiente Radial suave no sentido da fonte de luz com Temperatura +15, Desembaçar -15 e Exposição +0,35 para simular brilho dourado natural.',
      'Use a máscara Selecionar Assunto com Exposição +0,20 e Textura +10 para destacar o ponto focal sem clarear o fundo.',
      'Se o céu ficar claro demais, crie uma máscara Selecionar Céu e reduza Realces para -30 e Desembaçar +12.',
      'Ajuste Exposição e Temperatura por último de acordo com o balanço de branco original da sua câmera.',
    ],
  };
})(window);
