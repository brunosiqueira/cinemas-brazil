# Cinemas do Brasil

Disponível em: https://brunosiqueira.github.io/cinemas-brazil/

Aplicação estática em TypeScript, React, Vite e Apache ECharts que apresenta os registros anuais de complexos cinematográficos brasileiros por situação. O gráfico mantém separados os status **Aberto**, **Fechado** e **Fechado temporariamente**.

> Os dados são retratos anuais por complexo, não um histórico de eventos de abertura e fechamento. Por isso, o gráfico conta os registros em cada situação por ano.

A segunda visualização permite selecionar o país da obra no mapa-múndi ou na lista e compara as 20 maiores rendas totais por distribuidora. A renda é somada a partir de `RENDA_TOTAL`; o campo de país no arquivo é `PAIS_OBRA`. Países sem geometria na resolução do mapa continuam disponíveis na lista e no gráfico. Registros sem país são excluídos dessa agregação.

O panorama adicional em `/world` apresenta o mesmo arquivo de lançamentos em um globo ortográfico interativo criado com D3. Arraste para girar, use o scroll ou os controles para alterar o zoom e passe o cursor sobre um país para ver sua renda e quantidade de registros. Uma escala azul varia de renda menor para maior; países sem dados são exibidos em cinza.

## Desenvolvimento local

Requer Node.js 18 ou superior.

```sh
npm install
npm run dev
```

O Vite informa a URL local ao iniciar o servidor.

## Idiomas

A interface seleciona automaticamente português do Brasil (`pt-BR`) para navegadores em português e inglês dos Estados Unidos (`en-US`) para navegadores em inglês. Outros idiomas usam `pt-BR` como padrão. Durante o desenvolvimento com Vite, um seletor no topo permite alternar o idioma manualmente; ele não é incluído no build de produção. Os valores e nomes dos arquivos de dados permanecem no idioma original; valores monetários continuam identificados como BRL.

## Build estático

```sh
npm run build
npm run preview
```

O build de produção fica em `dist/`. O arquivo-fonte dos dados é servido como `dist/data/complexos-cinematograficos-evolucao-anual.json`.

## Atualização dos dados da ANCINE

Os arquivos de dados vêm diretamente das fontes oficiais:

- [Complexos cinematográficos — evolução anual](https://dados.ancine.gov.br/dados-abertos/complexos-cinematograficos-evolucao-anual.json)
- [Lançamentos comerciais por distribuidoras](https://dados.ancine.gov.br/dados-abertos/lancamentos-comerciais-por-distribuidoras.json)

Para remover manualmente os registros de países sem geometria no mapa do arquivo de distribuidoras, execute:

```sh
yarn clean:distributor-data
```

O comando é idempotente e remove somente registros de Cabo Verde, Cingapura, Hong Kong e Mônaco; os demais dados e o formato do arquivo são preservados. O workflow `.github/workflows/refresh-ancine-data.yml` baixa os dois arquivos semanalmente (segunda-feira, 08:00 UTC) ou sob demanda em **Actions > Refresh ANCINE datasets > Run workflow**. Ele valida os arquivos antes de substituí-los, aplica o mesmo filtro, compila o site e abre um pull request somente quando os arquivos de dados filtrados mudam; nunca atualiza `main` diretamente.

## Publicação no GitHub Pages

Na primeira configuração, abra **Settings > Pages** neste repositório e selecione **GitHub Actions** como origem de publicação. O workflow `.github/workflows/deploy-pages.yml` compila a aplicação e publica `dist/` no GitHub Pages.

Cada push à branch `main` inicia uma publicação — isso inclui o push criado ao mesclar um pull request. O workflow não publica branches de pull request. A configuração do Vite usa o caminho de projeto `/cinemas-brazil/` para os recursos e dados estáticos do Pages.

Para disponibilizar o endpoint de site do S3 diretamente, configure o acesso público necessário na AWS. Para produção, prefira distribuir por CloudFront com o bucket privado e as permissões apropriadas. Reenvie `dist/` após cada atualização dos dados ou da aplicação.
