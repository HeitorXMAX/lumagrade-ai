# LumaGrade AI — Engenharia Reversa de Edição para Adobe Lightroom

Aplicativo web movido pela **Gemini Interactions API (`v1`)** que analisa qualquer fotografia enviada e identifica todos os ajustes necessários para replicar a edição no **Adobe Lightroom Classic, CC ou Mobile** — incluindo download direto de arquivo de preset **`.xmp`**.

## Recursos

- **Análise multimodal em alta resolução (`gemini-4-neon`, `gemini-4-hydrogen` ou `gemini-4-carbon`)** com saída JSON estruturada.
- **Telemetria real de pixels no navegador**: gera histograma RGB + Luminância, detecta efeito *matte/fade* nos pretos, extrai paleta de cores dominantes e envia os dados numéricos junto da imagem para maior precisão.
- **Dois modos de análise**:
  - **Foto de Referência**: envie uma foto editada e descubra a receita completa.
  - **Comparação (Original + Referência)**: envie sua foto crua + a foto de referência para receber os ajustes exatos de *Antes → Depois*.
- **Painel completo estilo Adobe Lightroom**:
  - Básico (Temperatura, Matiz, Exposição, Contraste, Realces, Sombras, Brancos, Pretos, Textura, Claridade, Desembaçar, Vibração e Saturação)
  - Curva de Tons com gráfico SVG e regiões paramétricas
  - Misturador de Cores (HSL) para os 8 canais
  - Gradação de Cores (3 rodas visuais: Sombras, Tons Médios e Realces)
  - Detalhes (Nitidez e Redução de Ruído), Efeitos (Vinheta e Granulado) e Calibração
  - Máscaras e dicas práticas de finalização
- **Exportação direta de Preset `.XMP`** compatível com Lightroom Classic, CC e Mobile, além de cópia em texto.

## Como abrir (não precisa instalar nada!)

1. **Jeito mais rápido**: dê duplo clique em `index.html` para abrir direto no seu navegador (Chrome, Edge ou Firefox).
2. **Opcional (servidor local)**: clique com o botão direito em `abrir-app.ps1` → *Executar com o PowerShell* (abre em `http://localhost:8765`).

## Como usar com sua chave da Gemini API

1. Clique em **Configurar API Key** no topo do aplicativo.
2. Crie uma chave gratuita em [Google AI Studio](https://aistudio.google.com/apikey) e cole no campo.
3. A chave fica salva apenas no `localStorage` do seu navegador.
4. Envie ou cole (`Ctrl+V`) qualquer foto e clique em **Analisar edição para Lightroom**.
