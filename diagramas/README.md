# Diagramas

Cada imagem do tutorial existe em dois formatos, com o mesmo nome:

- **`.svg`**: a imagem que aparece no README.
- **`.excalidraw`**: a cena editável. Abra em [excalidraw.com](https://excalidraw.com) (menu **Abrir**, ou arraste o arquivo para a página) para editar ou desenhar por cima durante a aula.

Paleta: amarelo (`#e67700` / `#fff3bf`) para o DuckDB, azul (`#1971c2` / `#d0ebff`) para o S3, verde (`#2f9e44` / `#d3f9d8`) para a aplicação e para o caminho bom, vermelho para o caminho caro, roxo para o Arrow, amarelo-claro (`#fff9db`) para notas.

| Arquivo | Seção | Conteúdo |
|---|---|---|
| `01a-embutido-vs-cliente-servidor` | 1.a | dois processos e uma rede × o banco dentro do processo da aplicação, lendo arquivos onde eles estão |
| `01e-modelo-olist` | 1.e | as oito tabelas da Olist e as chaves que as ligam |
| `03a-anatomia-parquet` | 3.d | row groups, column chunks, estatísticas min/max e rodapé; projection e filter pushdown |
| `03b-particionamento-hive` | 3.f | diretórios `ano=`/`mes=` e a consulta que abre um arquivo em 108 |
| `05a-linha-vs-coluna-vetorizacao` | 5.a | armazenamento por linha × por coluna; execução tupla a tupla × vetorizada |
| `05b-execucao-paralela` | 5.d | morsels, duas threads com agregação parcial e a combinação final |
| `06-arrow-zero-copy` | 6.c | DuckDB → pandas (conversão e cópia) × DuckDB → Arrow (zero-copy), com os tempos medidos |
| `07-ducklake` | 7.e | catálogo num banco, Parquets e arquivos de delete no bucket, e os snapshots |
| `08-pipeline-medalhao` | 8.a | origem → bronze → prata → ouro → consumidores |

## Gerador

As cenas são geradas por código, em [`gerador/`](gerador/): uma cena por arquivo em `gerador/scenes/`, montada com a API de skeleton do Excalidraw e exportada pelo próprio Excalidraw num Chromium headless (Playwright). O Excalidraw vem do npm e é empacotado localmente com o esbuild, sem CDN.

```bash
cd diagramas/gerador && npm install
node export-all.mjs "$PWD/.."                      # todos
node export-all.mjs "$PWD/.." 07-ducklake          # só um
```

Sem Node na máquina, o mesmo pela imagem oficial do Playwright:

```bash
cd diagramas
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD":/work -w /work/gerador \
  mcr.microsoft.com/playwright:v1.65.2-noble \
  bash -c 'npm install --no-audit --no-fund && node export-all.mjs /work'
```

Se o Playwright não achar o navegador, aponte para um Chromium instalado: `CHROMIUM=/caminho/do/chromium node export-all.mjs "$PWD/.."`.
