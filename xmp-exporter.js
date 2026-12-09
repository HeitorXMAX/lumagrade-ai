// Exportador de Preset .XMP oficial do Adobe Lightroom Classic / CC / Mobile e texto copiável
(function (global) {
  const LG = (global.LumaGrade = global.LumaGrade || {});

  function sign(v, decimals = 0) {
    const num = Number(v) || 0;
    const formatted = decimals > 0 ? num.toFixed(decimals) : Math.round(num).toString();
    return num > 0 ? `+${formatted}` : formatted;
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function slugify(name) {
    return String(name || 'lumagrade-preset')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'lumagrade-preset';
  }

  function generateUuid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID().replace(/-/g, '').toUpperCase();
    }
    return 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX'.replace(/X/g, () =>
      Math.floor(Math.random() * 16).toString(16).toUpperCase()
    );
  }

  LG.generateLightroomXMP = function generateLightroomXMP(recipe) {
    const b = recipe.basico;
    const c = recipe.curvaDeTons;
    const h = recipe.hsl;
    const g = recipe.gradacaoDeCores;
    const d = recipe.detalhes;
    const e = recipe.efeitos;
    const cal = recipe.calibracao;

    const presetName = escapeXml(recipe.nomePreset || 'LumaGrade AI Preset');
    const uuid = generateUuid();

    // Converte pontos da curva para formato "x, y" do XMP
    const curvePoints = Array.isArray(c.pontosRGB) && c.pontosRGB.length >= 2
      ? [...c.pontosRGB]
          .sort((p1, p2) => p1.x - p2.x)
          .map((p) => `     <rdf:li>${Math.round(p.x)}, ${Math.round(p.y)}</rdf:li>`)
          .join('\n')
      : '     <rdf:li>0, 0</rdf:li>\n     <rdf:li>255, 255</rdf:li>';

    const hslAttrs = LG.HSL_CHANNELS.map((ch) => {
      return [
        `   crs:HueAdjustment${ch.xmp}="${sign(h.matiz[ch.key])}"`,
        `   crs:SaturationAdjustment${ch.xmp}="${sign(h.saturacao[ch.key])}"`,
        `   crs:LuminanceAdjustment${ch.xmp}="${sign(h.luminancia[ch.key])}"`,
      ].join('\n');
    }).join('\n');

    return `<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 7.0-c000">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
   xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
   crs:PresetType="Normal"
   crs:Cluster=""
   crs:UUID="${uuid}"
   crs:SupportsAmount2="True"
   crs:SupportsAmount="True"
   crs:SupportsColor="True"
   crs:SupportsMonochrome="True"
   crs:SupportsHighDynamicRange="True"
   crs:SupportsNormalDynamicRange="True"
   crs:SupportsSceneReferred="True"
   crs:SupportsOutputReferred="True"
   crs:RequiresRGBTables="False"
   crs:Version="16.2"
   crs:ProcessVersion="15.4"
   crs:IncrementalTemperature="${sign(b.temperatura)}"
   crs:IncrementalTint="${sign(b.matiz)}"
   crs:Exposure2012="${sign(b.exposicao, 2)}"
   crs:Contrast2012="${sign(b.contraste)}"
   crs:Highlights2012="${sign(b.realces)}"
   crs:Shadows2012="${sign(b.sombras)}"
   crs:Whites2012="${sign(b.brancos)}"
   crs:Blacks2012="${sign(b.pretos)}"
   crs:Texture="${sign(b.textura)}"
   crs:Clarity2012="${sign(b.claridade)}"
   crs:Dehaze="${sign(b.desembacar)}"
   crs:Vibrance="${sign(b.vibracao)}"
   crs:Saturation="${sign(b.saturacao)}"
   crs:ParametricShadows="${sign(c.regioes.sombras)}"
   crs:ParametricDarks="${sign(c.regioes.escuros)}"
   crs:ParametricLights="${sign(c.regioes.luzes)}"
   crs:ParametricHighlights="${sign(c.regioes.realces)}"
   crs:ParametricShadowSplit="25"
   crs:ParametricMidtoneSplit="50"
   crs:ParametricHighlightSplit="75"
   crs:Sharpness="${Math.round(d.nitidezIntensidade)}"
   crs:SharpenRadius="${Number(d.nitidezRaio).toFixed(1)}"
   crs:SharpenDetail="${Math.round(d.nitidezDetalhe)}"
   crs:SharpenEdgeMasking="${Math.round(d.nitidezMascara)}"
   crs:LuminanceSmoothing="${Math.round(d.reducaoRuidoLuminancia)}"
   crs:ColorNoiseReduction="${Math.round(d.reducaoRuidoCor)}"
${hslAttrs}
   crs:SplitToningShadowHue="${Math.round(g.sombras.matiz)}"
   crs:SplitToningShadowSaturation="${Math.round(g.sombras.saturacao)}"
   crs:SplitToningHighlightHue="${Math.round(g.realces.matiz)}"
   crs:SplitToningHighlightSaturation="${Math.round(g.realces.saturacao)}"
   crs:SplitToningBalance="${sign(g.equilibrio)}"
   crs:ColorGradeMidtoneHue="${Math.round(g.tonsMedios.matiz)}"
   crs:ColorGradeMidtoneSat="${Math.round(g.tonsMedios.saturacao)}"
   crs:ColorGradeShadowLum="${sign(g.sombras.luminancia)}"
   crs:ColorGradeMidtoneLum="${sign(g.tonsMedios.luminancia)}"
   crs:ColorGradeHighlightLum="${sign(g.realces.luminancia)}"
   crs:ColorGradeBlending="${Math.round(g.mesclagem)}"
   crs:ColorGradeGlobalHue="0"
   crs:ColorGradeGlobalSat="0"
   crs:ColorGradeGlobalLum="0"
   crs:PostCropVignetteAmount="${sign(e.vinhetaIntensidade)}"
   crs:PostCropVignetteMidpoint="${Math.round(e.vinhetaPontoMedio)}"
   crs:PostCropVignetteFeather="${Math.round(e.vinhetaDifusao)}"
   crs:PostCropVignetteRoundness="0"
   crs:PostCropVignetteStyle="1"
   crs:GrainAmount="${Math.round(e.granuladoIntensidade)}"
   crs:GrainSize="${Math.round(e.granuladoTamanho)}"
   crs:GrainFrequency="${Math.round(e.granuladoAspereza)}"
   crs:ShadowTint="${sign(cal.matizSombras)}"
   crs:RedHue="${sign(cal.vermelhoMatiz)}"
   crs:RedSaturation="${sign(cal.vermelhoSaturacao)}"
   crs:GreenHue="${sign(cal.verdeMatiz)}"
   crs:GreenSaturation="${sign(cal.verdeSaturacao)}"
   crs:BlueHue="${sign(cal.azulMatiz)}"
   crs:BlueSaturation="${sign(cal.azulSaturacao)}"
   crs:ToneCurveName2012="Custom"
   crs:HasSettings="True">
   <crs:Name>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">${presetName}</rdf:li>
    </rdf:Alt>
   </crs:Name>
   <crs:Group>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">LumaGrade AI</rdf:li>
    </rdf:Alt>
   </crs:Group>
   <crs:ToneCurvePV2012>
    <rdf:Seq>
${curvePoints}
    </rdf:Seq>
   </crs:ToneCurvePV2012>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
`;
  };

  LG.downloadLightroomXMP = function downloadLightroomXMP(recipe) {
    const xmp = LG.generateLightroomXMP(recipe);
    const blob = new Blob([xmp], { type: 'application/rdf+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugify(recipe.nomePreset)}.xmp`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  LG.formatRecipeAsText = function formatRecipeAsText(recipe) {
    const b = recipe.basico;
    const c = recipe.curvaDeTons;
    const h = recipe.hsl;
    const g = recipe.gradacaoDeCores;
    const d = recipe.detalhes;
    const e = recipe.efeitos;
    const cal = recipe.calibracao;

    const lines = [
      `=== RECEITA LIGHTROOM: ${recipe.nomePreset} ===`,
      `Estilo: ${recipe.resumoEstilo}`,
      `Iluminação: ${recipe.tipoIluminacao}`,
      `Perfil sugerido: ${recipe.perfilSugerido}`,
      '',
      '[ BÁSICO ]',
      `Temperatura: ${sign(b.temperatura)} | Matiz: ${sign(b.matiz)}`,
      `Exposição: ${sign(b.exposicao, 2)} EV | Contraste: ${sign(b.contraste)}`,
      `Realces: ${sign(b.realces)} | Sombras: ${sign(b.sombras)}`,
      `Brancos: ${sign(b.brancos)} | Pretos: ${sign(b.pretos)}`,
      `Textura: ${sign(b.textura)} | Claridade: ${sign(b.claridade)} | Desembaçar: ${sign(b.desembacar)}`,
      `Vibração: ${sign(b.vibracao)} | Saturação: ${sign(b.saturacao)}`,
      '',
      '[ CURVA DE TONS ]',
      c.descricao,
      `Pontos RGB: ${c.pontosRGB.map((p) => `(${p.x}, ${p.y})`).join(' → ')}`,
      `Regiões — Realces: ${sign(c.regioes.realces)} | Luzes: ${sign(c.regioes.luzes)} | Escuros: ${sign(c.regioes.escuros)} | Sombras: ${sign(c.regioes.sombras)}`,
      '',
      '[ MISTURADOR DE CORES (HSL) ]',
      ...LG.HSL_CHANNELS.map(
        (ch) =>
          `${ch.label}: Matiz ${sign(h.matiz[ch.key])} | Sat ${sign(h.saturacao[ch.key])} | Lum ${sign(h.luminancia[ch.key])}`
      ),
      '',
      '[ GRADAÇÃO DE CORES ]',
      `Sombras: Matiz ${g.sombras.matiz}° | Sat ${g.sombras.saturacao} | Lum ${sign(g.sombras.luminancia)}`,
      `Tons Médios: Matiz ${g.tonsMedios.matiz}° | Sat ${g.tonsMedios.saturacao} | Lum ${sign(g.tonsMedios.luminancia)}`,
      `Realces: Matiz ${g.realces.matiz}° | Sat ${g.realces.saturacao} | Lum ${sign(g.realces.luminancia)}`,
      `Mesclagem: ${g.mesclagem} | Equilíbrio: ${sign(g.equilibrio)}`,
      '',
      '[ DETALHES ]',
      `Nitidez: Intensidade ${d.nitidezIntensidade} | Raio ${Number(d.nitidezRaio).toFixed(1)} | Detalhe ${d.nitidezDetalhe} | Máscara ${d.nitidezMascara}`,
      `Redução de Ruído: Luminância ${d.reducaoRuidoLuminancia} | Cor ${d.reducaoRuidoCor}`,
      '',
      '[ EFEITOS ]',
      `Vinheta: Intensidade ${sign(e.vinhetaIntensidade)} | Ponto Médio ${e.vinhetaPontoMedio} | Difusão ${e.vinhetaDifusao}`,
      `Granulado: Intensidade ${e.granuladoIntensidade} | Tamanho ${e.granuladoTamanho} | Aspereza ${e.granuladoAspereza}`,
      '',
      '[ CALIBRAÇÃO ]',
      `Matiz Sombras: ${sign(cal.matizSombras)}`,
      `Vermelho: Matiz ${sign(cal.vermelhoMatiz)} | Sat ${sign(cal.vermelhoSaturacao)}`,
      `Verde: Matiz ${sign(cal.verdeMatiz)} | Sat ${sign(cal.verdeSaturacao)}`,
      `Azul: Matiz ${sign(cal.azulMatiz)} | Sat ${sign(cal.azulSaturacao)}`,
      '',
      '[ MÁSCARAS E DICAS FINAIS ]',
      ...(recipe.mascarasEDicas || []).map((tip, idx) => `${idx + 1}. ${tip}`),
    ];

    return lines.join('\n');
  };
})(window);
