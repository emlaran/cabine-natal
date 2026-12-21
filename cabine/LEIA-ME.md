# Cabine de Natal da Família — @dramanulara

Tudo roda dentro do navegador. Nenhuma foto é enviada a servidores nem fica gravada depois de fechar a página.

## Como usar no MacBook (jeito mais simples)
1. Abra o app **Terminal**.
2. Digite `cd ` (com espaço), arraste a pasta `cabine` para a janela do Terminal e aperte Enter.
3. Digite `python3 -m http.server 8000` e aperte Enter.
4. No Safari ou Chrome abra **http://localhost:8000** e aperte Cmd+Ctrl+F (tela cheia) ou use o botão de tela cheia do site.
   (`localhost` é tratado como endereço seguro, então a câmera funciona.)

Não abra o `index.html` com duplo clique: o Safari bloqueia a câmera em arquivos locais.

## Como publicar com HTTPS (para abrir por link)
Qualquer hospedagem estática serve. Exemplos: Netlify Drop (arraste a pasta em app.netlify.com/drop), GitHub Pages ou Vercel.
A câmera só funciona em endereços https://.

## Imagens opcionais do cabeçalho
Coloque estes arquivos PNG na pasta `assets/` e eles aparecem sozinhos:
- `cabecalho-esquerda.png` — enfeite do canto superior esquerdo
- `cabecalho-direita.png` — enfeite do canto superior direito
- `natal2026.png` — selo "Natal 2026" (sem o arquivo, aparece o texto "Natal 2026")

## Arquivos de imagem usados
- `assets/capa.jpg` — capa (árvore clicável)
- `assets/rodape.png` — rodapé
- `assets/papeis/` — os 6 modelos de papel
- `assets/carimbos/` — os 13 carimbos (PNG com fundo transparente)

## Dicas
- Salvar gera PNG em alta resolução (1800 x 5400 px). Compartilhar envia um JPG mais leve.
- Compartilhar usa o menu nativo do Mac (inclui AirDrop) no Safari. No Chrome, se o menu não abrir, a imagem é baixada.
- Atalhos no editor: Delete remove o carimbo selecionado, Cmd+Z desfaz.
