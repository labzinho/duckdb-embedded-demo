# DuckDB: o banco analítico embutido

Author: Prof. Barbosa<br>
Contact: infobarbosa@gmail.com<br>
Github: [labzinho](https://github.com/labzinho)

[DuckDB](https://duckdb.org/) é um banco de dados **analítico** que roda **dentro do processo** de quem o usa: não há servidor para instalar, usuário para criar nem porta para abrir. Ele lê CSV, Parquet e JSON direto do disco ou de um bucket S3, executa SQL analítico com a técnica dos bancos colunares e devolve o resultado para o terminal, para um script Python ou para um DataFrame. Este roteiro conta essa história a partir de um caso: a **Olist**, um marketplace brasileiro, cujos dados públicos de cerca de 100 mil pedidos você vai analisar sem subir nenhum cluster.

Na Parte 1 você conhece o DuckDB: o que é um banco embutido, onde ele se aplica e o que ele cobra. Na Parte 2 você trabalha com ele: consulta os CSVs da Olist sem carregá-los, converte para Parquet e mede o ganho, responde às perguntas do negócio com SQL analítico e abre o motor para ver compressão, paralelismo e uso de memória. Na Parte 3 você leva o DuckDB para fora do terminal: para o Python, para um data lake em S3 com DuckLake e para um pipeline em camadas, de ponta a ponta.

Os comandos são copy-paste no terminal do laboratório, na ordem em que aparecem.

---

## O que você vai saber fazer ao final

- Explicar o que é um banco **embutido** (*in-process*) e como ele difere de um banco cliente-servidor.
- Dizer quando o DuckDB substitui um cluster, e quando não substitui.
- Consultar CSV e Parquet direto do arquivo, sem carga prévia, e deixar o DuckDB descobrir os tipos.
- Converter dados para **Parquet**, ler os metadados do arquivo e medir o efeito de **projection pushdown** e **filter pushdown** com `EXPLAIN ANALYZE`.
- Particionar arquivos no estilo **Hive** e explicar quando isso ajuda e quando atrapalha.
- Escrever SQL analítico: funções de janela, `QUALIFY`, `PIVOT`, `GROUP BY ALL`.
- Explicar execução **colunar e vetorizada**, compressão por coluna, paralelismo e o que acontece quando os dados não cabem na memória.
- Usar o DuckDB no **Python** com pandas, Polars e Arrow, e explicar por que o Arrow é mais rápido que o pandas na troca de dados.
- Ler e gravar Parquet num bucket **S3** e criar tabelas **DuckLake**, com snapshots e *time travel*.
- Montar um pipeline **bronze → prata → ouro** só com SQL.

---

## Pré-requisitos

- Acesso ao **AWS Academy** (o ambiente é uma instância EC2 criada por um script, logo a seguir).
- Um navegador. Nada precisa ser instalado: o DuckDB, o Python com pandas, Polars e PyArrow, a AWS CLI e um S3 local já vêm no ambiente.
- SQL básico: `SELECT`, `WHERE`, `GROUP BY` e `JOIN`.

Fora da aula, o mesmo ambiente roda em qualquer máquina com **Docker** e cerca de **4 GB de RAM** livres — veja o [Apêndice C](#c-execução-local).

---

## Índice

[O ambiente](#o-ambiente)

**Parte 1 — O DuckDB**

1. [DuckDB](#1-duckdb)

**Parte 2 — Analisando dados no terminal**

2. [Primeiros passos](#2-primeiros-passos)
3. [Do CSV ao Parquet](#3-do-csv-ao-parquet)
4. [SQL analítico](#4-sql-analítico)
5. [Por dentro do motor](#5-por-dentro-do-motor)

**Parte 3 — O DuckDB numa arquitetura**

6. [DuckDB no Python](#6-duckdb-no-python)
7. [Data lake: S3 e DuckLake](#7-data-lake-s3-e-ducklake)
8. [Um pipeline em camadas](#8-um-pipeline-em-camadas)

[9. Desafio](#9-desafio)

[Referências](#referências)

**Apêndices**

- [A. Encerrando o ambiente](#a-encerrando-o-ambiente)
- [B. Troubleshooting](#b-troubleshooting)
- [C. Execução local](#c-execução-local)

---

## O ambiente

O laboratório roda em uma instância **AWS EC2** (`t3.large`: 2 vCPUs e 8 GB de RAM) criada automaticamente a partir do **AWS CloudShell**. A instância executa um único container, `duckdb-lab`, com o **code-server** (Visual Studio Code no navegador), o **DuckDB** (linha de comando e pacote Python) e um **S3 local**, que faz o papel do Amazon S3 na Parte 3.

> **ATENÇÃO:**
> 1. **Região:** utilize sempre a região **Norte da Virgínia (`us-east-1`)** no Console AWS.
> 2. **Custos:** a instância EC2 e o volume EBS consomem créditos do seu laboratório AWS Academy. Ao encerrar a aula, garanta que a instância esteja parada (**Stopped**) ou aguarde o desligamento automático da sessão.
> 3. **Não recrie a máquina para continuar o trabalho:** cada execução do `launch-lab.sh` cria uma instância **nova e vazia**, com data e hora no nome. Se a sua instância já existir, siga as instruções de [Retomando o laboratório](#retomando-o-laboratório). Se precisar mesmo recriar, encerre a anterior (**Instance state** > **Terminate instance**) para não consumir créditos.

### Passo 1: Abrir o AWS CloudShell

1. Faça login no Console da AWS através do seu painel do AWS Academy.
2. Certifique-se de que a região selecionada no canto superior direito é **N. Virginia (`us-east-1`)**.
3. No topo do console, clique no ícone do **AWS CloudShell** (`>_`) ao lado da barra de pesquisa.
4. Aguarde o terminal do CloudShell carregar.

### Passo 2: Executar o script de provisionamento

No terminal do CloudShell, execute:

<!-- executor: pular -->
```sh
curl -sS https://raw.githubusercontent.com/labzinho/duckdb-embedded-demo/main/launch-lab.sh | bash

```

O script realiza de forma automatizada:

- Descoberta da VPC padrão e de uma subnet pública.
- Criação do Security Group `lab-duckdb-sg`, liberando as portas `8080` (IDE) e `22` (SSH).
- Lançamento de uma nova instância EC2 `lab-duckdb-embedded-AAAA-MM-DD_HH_MI_SS` (`t3.large`, sufixo com a data e hora da execução, Ubuntu 24.04, 30 GB gp3).
- Instalação do Docker e inicialização do container `duckdb-lab`.
- Exibição do IP público e do link de acesso.

### Passo 3: Acessar a IDE

1. Abra no navegador o link exibido ao final do script: `http://<IP-PUBLICO>:8080`.
2. Caso a página não responda, **aguarde de 3 a 5 minutos** para que o Docker conclua o download da imagem e atualize o navegador.
3. O code-server abre diretamente na IDE, sem solicitar senha.
4. Abra um terminal: menu superior (três linhas horizontais) > **Terminal** > **New Terminal**.

> **Atenção!** Todos os comandos deste laboratório são executados no **terminal do code-server**, na pasta `/home/barbosa/project`, que é onde o terminal já abre. O CloudShell só serve para criar a instância.

### Retomando o laboratório

Se a sessão do AWS Academy expirar, a instância será parada. **Não execute o `launch-lab.sh` novamente:** ele criaria uma instância nova, sem o seu trabalho.

1. No Console AWS (`us-east-1`), acesse **EC2** > **Instances**.
2. Selecione a sua instância **`lab-duckdb-embedded-<data e hora>`** (se houver mais de uma, a mais recente) e clique em **Instance state** > **Start instance**.
3. Aguarde o status **Running** e copie o novo **Public IPv4 address** (ele muda a cada reinício).
4. Acesse `http://<NOVO_IP_PUBLICO>:8080`. O container reinicia automaticamente, e os seus arquivos — o banco `olist.duckdb`, os Parquets que você gerou e o conteúdo do bucket — são preservados.

### O que acontece no primeiro boot

O container sobe o S3 local e, em segundo plano, copia os CSVs da Olist para a pasta `dados/olist` e cria o bucket `lakehouse`. Isso leva poucos segundos. Para conferir:

```sh
cat /var/log/lab/carga.log

```

```
[carga] Primeiro boot: preparando os dados do laboratório.
Copiando os CSVs do Olist para /home/barbosa/project/dados/olist...
  olist_customers_dataset.csv: ok
  olist_geolocation_dataset.csv: ok
  olist_order_items_dataset.csv: ok
  olist_order_payments_dataset.csv: ok
  olist_order_reviews_dataset.csv: ok
  olist_orders_dataset.csv: ok
  olist_products_dataset.csv: ok
  olist_sellers_dataset.csv: ok
  product_category_name_translation.csv: ok
Aguardando o S3 local (porta 9000)...
Bucket lakehouse: ok
Dados prontos.
```

A última linha é a que importa: `Dados prontos.` Se ela ainda não apareceu, espere alguns segundos e repita o `cat`.

> A preparação roda **só no primeiro boot**. Quando a instância é religada, nada é copiado de novo — o que você fez continua lá.

### Verificando o ambiente

```sh
curl -sS https://raw.githubusercontent.com/labzinho/duckdb-embedded-demo/main/scripts/check.sh | bash

```

```
Ferramentas
  ✓ duckdb (linha de comando) v2.0.1
  ✓ duckdb (Python) v2.0.1
  ✓ pandas 3.1.2
  ✓ polars 2.2.0
  ✓ pyarrow 26.0.1
  ✓ aws-cli/2.43.3

Extensões do DuckDB
  ✓ httpfs instalada
  ✓ ducklake instalada

Dados do curso
  ✓ preparação do primeiro boot concluída
  ✓ dados/olist: 9 CSVs da Olist
  ✓ olist_orders_dataset.csv: 99441 pedidos

S3 local
  ✓ respondendo em http://localhost:9000
  ✓ bucket lakehouse

O que você já criou
  ! olist.duckdb: ainda não criado — você o cria na seção 2.e
  ! dados/historico/itens.csv: ainda não criado — seção 3
  ! dados/historico/itens.parquet: ainda não criado — seção 3
  ! dados/historico/itens_ordenado.parquet: ainda não criado — seção 3
  ! secret s3_lab: ainda não criado — seção 7.b

Resultado
  Ambiente pronto.
```

Os avisos (`!`) são esperados neste momento: indicam arquivos que você mesmo vai criar ao longo do roteiro. Guarde este comando. Sempre que uma seção não se comportar como o texto descreve, rode-o: ele diz o que está faltando em vez de deixar você adivinhar.

### Convenções

- **Rótulos.** Cada bloco de comando começa com um rótulo como `# 3.c.2`: seção 3, subseção c, segundo bloco. O rótulo é um comentário; pode copiá-lo junto.
- **Saída esperada.** O bloco logo abaixo de um comando, sem rótulo, é a saída que ele produziu numa execução real do laboratório, numa máquina do mesmo porte da sua.
- **Tempos.** As linhas `Run Time (s): real ... user ... sys ...` e os tempos dos planos de execução (`Total Time`, `120.0ms`) mudam a cada execução. Compare a **ordem de grandeza** — um segundo contra um centésimo de segundo —, não os dígitos.
- **Valores que mudam a cada execução:** datas e horas de criação de arquivos e de snapshots, nomes de arquivos gerados com identificador único (`ducklake-01a2...parquet`), números de processo (`PID`) e tamanhos que dependem da compressão podem diferir dos do texto. Os **resultados das consultas** — contagens, somas, médias — devem bater exatamente.
- **`NÃO EXECUTAR!`** Um bloco que começa assim é só para leitura.

**→ Parte 1.** O ambiente está no ar, e os dados estão na pasta. Antes de consultá-los: o que é o DuckDB, para que ele serve e o que ele cobra.

---

# Parte 1 — O DuckDB

## 1. DuckDB

### 1.a. O que é: um banco analítico embutido

A maioria dos bancos que você conhece — PostgreSQL, MySQL, Oracle, ClickHouse — segue o modelo **cliente-servidor**: o banco é um processo separado, normalmente em outra máquina, e a aplicação conversa com ele pela rede. Para consultar, é preciso instalar o servidor, criar usuários, abrir portas, e cada resultado viaja serializado pelo protocolo do banco.

O DuckDB é **embutido** (*in-process*): é uma biblioteca que roda dentro do processo de quem a usa. Quando um script Python faz `import duckdb`, o banco passa a existir ali dentro, na mesma memória do script. Não há servidor, não há rede, e o resultado de uma consulta pode ser entregue ao Python sem cópia.

![Em cima, o modelo cliente-servidor: a aplicação envia SQL pela rede a um processo de banco separado, que lê os dados do disco dele e devolve o resultado serializado. Embaixo, o modelo embutido: o DuckDB é uma biblioteca dentro do processo da aplicação, que lê arquivos CSV, Parquet e objetos S3 diretamente e entrega o resultado na própria memória do processo](diagramas/01a-embutido-vs-cliente-servidor.svg)

A ideia não é nova: o **SQLite** é embutido há mais de vinte anos, e é provavelmente o banco mais instalado do mundo, em todo celular e navegador. Mas o SQLite é **transacional** (OLTP): guarda linha a linha e é ótimo para buscar e alterar poucos registros. O DuckDB é o equivalente **analítico** (OLAP): guarda coluna a coluna e é feito para varrer milhões de linhas e agregar. Por isso costuma ser apresentado como *"o SQLite da análise de dados"*.

O projeto nasceu em 2018 no **CWI**, o instituto nacional de pesquisa em matemática e computação da Holanda — o mesmo grupo que criou o MonetDB e a execução vetorizada que hoje está em quase todo motor analítico. É código aberto, sob licença MIT, mantido pela DuckDB Foundation, e chegou à versão 1.0 em 2024. Este laboratório usa a versão **2.0**.

### 1.b. Onde o DuckDB se aplica

O DuckDB se destaca quando três condições aparecem juntas: **a pergunta é analítica** (varrer e agregar, não buscar um registro), **os dados cabem numa máquina** (o que hoje significa centenas de gigabytes, às vezes alguns terabytes) e **quem pergunta é uma pessoa ou um programa só**, não milhares de usuários ao mesmo tempo.

| Caso de uso | O que o DuckDB resolve |
|---|---|
| **Análise exploratória** | abrir um CSV ou um Parquet de vários gigabytes e responder perguntas em segundos, no próprio notebook |
| **Transformação de arquivos** | converter CSV em Parquet, limpar, juntar e particionar, sem Spark e sem cluster |
| **Pipelines de dados** | etapas de ETL dentro de um job Python, de um contêiner ou de uma função serverless; motor do `dbt` em projetos pequenos e médios |
| **Consulta ao data lake** | ler Parquet, Iceberg ou DuckLake num bucket S3 direto do laptop, só as colunas e os arquivos necessários |
| **Aplicações de dados** | um painel ou uma API que agrega dados locais sem depender de um data warehouse |
| **Testes** | rodar localmente o SQL de um pipeline que em produção roda em Spark ou num warehouse |

O avesso importa tanto quanto. O DuckDB é a escolha errada para o **sistema transacional** de uma aplicação, com muitos usuários gravando ao mesmo tempo: ele aceita **um processo escritor por vez** num arquivo de banco (seção 5.g). Também não é a escolha para dados que **não cabem numa máquina**, nem para servir **muitos usuários concorrentes** como um data warehouse compartilhado. Para isso existem PostgreSQL, Spark, ClickHouse, Snowflake.

### 1.c. O que o DuckDB oferece, e o que cobra

| Característica | O que significa |
|---|---|
| **Zero instalação** | Um binário de linha de comando, ou `pip install duckdb`. Nada para configurar. |
| **Lê os arquivos onde estão** | CSV, Parquet, JSON, Excel, bancos PostgreSQL e MySQL, objetos S3 — sem carga prévia. |
| **Colunar e vetorizado** | Processa lotes de valores de uma coluna de cada vez; usa todos os núcleos da máquina. |
| **SQL completo** | Janelas, `JOIN` de todos os tipos, subconsultas, CTEs recursivas, e extensões próprias que tornam o SQL mais curto. |
| **Integração com DataFrames** | Consulta um DataFrame pandas ou Polars pelo nome, e devolve o resultado como DataFrame. |
| **Transações ACID** | Num arquivo `.duckdb`, as alterações são atômicas e duráveis. |
| **Uma máquina só** | Não distribui o processamento entre servidores. Escala com a máquina, não com o cluster. |
| **Um escritor por vez** | Vários processos podem ler o mesmo arquivo; só um pode alterá-lo. |

As duas últimas linhas são o preço da simplicidade. Sem servidor, não há quem coordene vários processos escrevendo no mesmo arquivo, nem quem divida o trabalho entre máquinas. O DuckDB aposta que, para a maior parte das perguntas analíticas, **uma máquina moderna basta**: um servidor comum tem dezenas de núcleos e centenas de gigabytes de memória, e a maioria das bases analíticas reais é menor do que isso. O argumento ficou conhecido pelo título de um artigo de 2023, [*Big Data is Dead*](https://motherduck.com/blog/big-data-is-dead/), de Jordan Tigani, que trabalhou no BigQuery.

### 1.d. Como ele se encaixa numa arquitetura

O DuckDB raramente é o banco central de uma empresa. Ele aparece **ao redor** dos dados, em três papéis comuns:

- **Motor de consulta sobre o data lake.** Os dados ficam em arquivos Parquet num object storage (S3, GCS, Azure Blob), num formato de tabela como Iceberg, Delta ou DuckLake. Spark grava, o DuckDB lê — do laptop do analista, de um notebook, de uma função serverless.
- **Motor de transformação.** Etapas de pipeline que antes pediam um cluster Spark — converter, limpar, juntar, agregar alguns gigabytes — rodam num contêiner com o DuckDB, em segundos e sem cluster para manter.
- **Banco analítico da aplicação.** Um painel, um relatório ou uma API que precisa agregar dados localmente, com o banco empacotado junto do código.

Em comum: o DuckDB **não é dono dos dados**. Eles ficam em arquivos abertos, que outras ferramentas também leem. Por isso ele convive com Spark, com warehouses e com bancos transacionais, em vez de substituí-los. Você vai montar essa arquitetura, em miniatura, na Parte 3.

### 1.e. O caso deste laboratório: Olist

A [Olist](https://olist.com/) conecta pequenos lojistas aos grandes marketplaces brasileiros. Em 2018 ela publicou um conjunto de dados real e anonimizado com cerca de **100 mil pedidos** feitos entre 2016 e 2018: quem comprou, o que comprou, de quem, como pagou, quando chegou e que nota deu à entrega. É uma das bases públicas mais usadas para ensinar análise de dados no Brasil.

![O modelo de dados da Olist: no centro, pedidos; ligados a ele, clientes (pelo customer_id), itens (pelo order_id), pagamentos e avaliações; os itens ligam-se a produtos e a vendedores. As setas ligam colunas de mesmo nome](diagramas/01e-modelo-olist.svg)

Você é a pessoa de dados da Olist. O time de negócio quer respostas — onde se vende mais, que categorias lideram em cada estado, como evoluiu o faturamento, se o atraso na entrega derruba a nota do cliente — e você tem os CSVs, um terminal e nenhum cluster. Ao longo do roteiro, as mesmas perguntas vão passar por CSV, Parquet, tabelas do DuckDB, DataFrames e, no fim, por um data lake em S3.

A base real é pequena para sentir um motor analítico: 112 mil itens de pedido cabem em qualquer ferramenta. Por isso, na seção 3, você vai fabricar um **histórico sintético de 10 milhões de itens**, a partir dos itens, clientes e produtos reais.

### 1.f. O que existe no ambiente

```sh
# 1.f.1
duckdb --version

```

```
v2.0.1 (Cyanoptera) 8d78114e90
```

```sh
# 1.f.2
ls -lh dados/olist/

```

```
total 121M
-rw-r--r-- 1 barbosa barbosa 8.7M Dec  6 11:45 olist_customers_dataset.csv
-rw-r--r-- 1 barbosa barbosa  59M Dec  6 11:45 olist_geolocation_dataset.csv
-rw-r--r-- 1 barbosa barbosa  15M Dec  6 11:45 olist_order_items_dataset.csv
-rw-r--r-- 1 barbosa barbosa 5.6M Dec  6 11:45 olist_order_payments_dataset.csv
-rw-r--r-- 1 barbosa barbosa  14M Dec  6 11:45 olist_order_reviews_dataset.csv
-rw-r--r-- 1 barbosa barbosa  17M Dec  6 11:45 olist_orders_dataset.csv
-rw-r--r-- 1 barbosa barbosa 2.3M Dec  6 11:45 olist_products_dataset.csv
-rw-r--r-- 1 barbosa barbosa 171K Dec  6 11:45 olist_sellers_dataset.csv
-rw-r--r-- 1 barbosa barbosa 2.6K Dec  6 11:45 product_category_name_translation.csv
```

Nove CSVs, um por tabela do modelo acima. O maior, `olist_geolocation_dataset.csv`, tem os CEPs com latitude e longitude e não será usado neste roteiro.

### 1.g. O que você deve conseguir explicar

- A diferença entre um banco embutido e um banco cliente-servidor, e o que se ganha e o que se perde com cada um.
- Por que o DuckDB é chamado de "SQLite da análise", e o que separa os dois.
- Três situações em que o DuckDB é uma boa escolha, e duas em que não é.
- Por que o DuckDB convive com Spark e com data warehouses em vez de substituí-los.

**→ Parte 2.** Chega de teoria. Os CSVs da Olist estão na pasta; vamos consultá-los sem carregar nada.

---

# Parte 2 — Analisando dados no terminal

## 2. Primeiros passos

### 2.a. A linha de comando

O DuckDB vem com uma linha de comando, `duckdb`. Sem argumentos, ela abre um banco **em memória** e espera comandos. Neste roteiro, em vez de digitar dentro dela, você vai passar o SQL de fora, de dois jeitos. O primeiro, `-c`, executa um comando e sai:

```sh
# 2.a.1
duckdb -c "SELECT 42 AS resposta, version() AS versao"

```

```
┌──────────┬─────────┐
│ resposta │ versao  │
│  int32   │ varchar │
├──────────┼─────────┤
│       42 │ v2.0.1  │
└──────────┴─────────┘
```

O segundo, para vários comandos, é o *heredoc* do shell: tudo entre `<<'SQL'` e a linha `SQL` vai para o DuckDB, como se fosse digitado lá dentro.

```sh
# 2.a.2
duckdb <<'SQL'
SELECT 'primeiro' AS comando;
SELECT 'segundo' AS comando;
SQL

```

```
┌──────────┐
│ comando  │
│ varchar  │
├──────────┤
│ primeiro │
└──────────┘
┌─────────┐
│ comando │
│ varchar │
├─────────┤
│ segundo │
└─────────┘
```

> Se quiser explorar à vontade, digite só `duckdb` para entrar no modo interativo. `.help` lista os comandos especiais (os que começam com ponto) e `.quit` (ou `Control+D`) sai.

### 2.b. Consultando um CSV sem carregá-lo

No DuckDB, o nome de um arquivo pode aparecer onde apareceria o nome de uma tabela:

```sh
# 2.b.1
duckdb -c "SELECT order_id, order_status, order_purchase_timestamp FROM 'dados/olist/olist_orders_dataset.csv' LIMIT 5"

```

```
┌──────────────────────────────────┬──────────────┬──────────────────────────┐
│             order_id             │ order_status │ order_purchase_timestamp │
│             varchar              │   varchar    │        timestamp         │
├──────────────────────────────────┼──────────────┼──────────────────────────┤
│ e481f51cbdc54678b7cc49136f2d6af7 │ delivered    │ 2017-10-02 10:56:33      │
│ 53cdb2fc8bc7dce0b6741e2150273451 │ delivered    │ 2018-07-24 20:41:37      │
│ 47770eb9100c2d0c44946d9cf07ec65d │ delivered    │ 2018-08-08 08:38:49      │
│ 949d5b44dbf5de918fe9c16f97b45f8a │ delivered    │ 2017-11-18 19:28:06      │
│ ad21c59c0840e6cb83a9ceb5573f8159 │ delivered    │ 2018-02-13 21:18:39      │
└──────────────────────────────────┴──────────────┴──────────────────────────┘
```

Não houve `CREATE TABLE`, nem importação, nem definição de colunas. O DuckDB abriu o arquivo, descobriu o separador, o cabeçalho e o tipo de cada coluna, e leu só o necessário para devolver cinco linhas. O mesmo vale para uma agregação sobre o arquivo inteiro:

```sh
# 2.b.2
duckdb -c "
SELECT order_status, count(*) AS pedidos
FROM 'dados/olist/olist_orders_dataset.csv'
GROUP BY order_status
ORDER BY pedidos DESC"

```

```
┌──────────────┬─────────┐
│ order_status │ pedidos │
│   varchar    │  int64  │
├──────────────┼─────────┤
│ delivered    │   96478 │
│ shipped      │    1107 │
│ canceled     │     625 │
│ unavailable  │     609 │
│ invoiced     │     314 │
│ processing   │     301 │
│ created      │       5 │
│ approved     │       2 │
└──────────────┴─────────┘
```

São 99.441 pedidos; 97% deles entregues.

### 2.c. Os tipos que o DuckDB descobriu

Um CSV é só texto. Quem decide que `order_purchase_timestamp` é uma data é o leitor do arquivo. O DuckDB examina uma amostra das linhas (o *sniffer*) e escolhe o tipo mais específico que serve para todas:

```sh
# 2.c.1
duckdb -c "DESCRIBE FROM 'dados/olist/olist_orders_dataset.csv'"

```

```
┌─────────────────────────────────────────┐
│  dados/olist/olist_orders_dataset.csv   │
│                                         │
│ order_id                      varchar   │
│ customer_id                   varchar   │
│ order_status                  varchar   │
│ order_purchase_timestamp      timestamp │
│ order_approved_at             timestamp │
│ order_delivered_carrier_date  timestamp │
│ order_delivered_customer_date timestamp │
│ order_estimated_delivery_date timestamp │
└─────────────────────────────────────────┘
```

As cinco colunas de data viraram `TIMESTAMP`, sem nenhuma indicação de formato. Isso permite operar com elas imediatamente — subtrair datas, extrair o mês, comparar — em vez de tratar texto.

> **Atenção!** A detecção é uma aposta baseada numa amostra. Em arquivos sujos (datas em formatos misturados, números com vírgula decimal), ela pode errar ou cair para `VARCHAR`. Quando isso acontece, `read_csv` aceita os tipos explicitamente: `read_csv('arquivo.csv', columns = {'coluna': 'DATE', ...})`, ou formatos com `dateformat` e `decimal_separator`.

### 2.d. Um raio-X da tabela: `SUMMARIZE`

Antes de analisar uma base, vale saber o que tem nela: faixas de valores, quantos distintos, quantos nulos. `SUMMARIZE` calcula tudo isso para todas as colunas de uma vez:

```sh
# 2.d.1
duckdb -c "
SELECT column_name, column_type, min, max, approx_unique, null_percentage
FROM (SUMMARIZE FROM 'dados/olist/olist_order_items_dataset.csv')"

```

```
┌─────────────────────┬─────────────┬──────────────────────────────────┬──────────────────────────────────┬───────────────┬─────────────────┐
│     column_name     │ column_type │               min                │               max                │ approx_unique │ null_percentage │
│       varchar       │   varchar   │             varchar              │             varchar              │     int64     │  decimal(9,2)   │
├─────────────────────┼─────────────┼──────────────────────────────────┼──────────────────────────────────┼───────────────┼─────────────────┤
│ order_id            │ VARCHAR     │ 00010242fe8c5a6d1ba2dd792cb16214 │ fffe41c64501cc87c801fd61db3f6244 │         98921 │            0.00 │
│ order_item_id       │ BIGINT      │ 1                                │ 21                               │            21 │            0.00 │
│ product_id          │ VARCHAR     │ 00066f42aeeb9f3007548bb9d3f33c38 │ fffe9eeff12fcbd74a2f2b007dde0c58 │         32523 │            0.00 │
│ seller_id           │ VARCHAR     │ 0015a82c2db000af6aaaf3ae2ecb0532 │ ffff564a4f9085cd26170f4732393726 │          3080 │            0.00 │
│ shipping_limit_date │ TIMESTAMP   │ 2016-09-19 00:15:34              │ 2020-04-09 22:35:08              │         89981 │            0.00 │
│ price               │ DOUBLE      │ 0.85                             │ 6735.0                           │          5938 │            0.00 │
│ freight_value       │ DOUBLE      │ 0.0                              │ 409.68                           │          6667 │            0.00 │
└─────────────────────┴─────────────┴──────────────────────────────────┴──────────────────────────────────┴───────────────┴─────────────────┘
```

Num comando você aprendeu que o maior pedido tem 21 itens (`order_item_id`), que o preço vai de R$ 0,85 a R$ 6.735,00, que há cerca de 3 mil vendedores e que nenhuma coluna tem nulos. `approx_unique` é uma **estimativa** (pelo algoritmo HyperLogLog): por isso o número de pedidos distintos não sai exato.

### 2.e. Do arquivo para o banco

Consultar o CSV direto é ótimo para explorar. Para trabalhar de verdade, compensa carregar os dados num **arquivo de banco** do DuckDB: o CSV é relido e reinterpretado a cada consulta, enquanto a tabela já está tipada, comprimida e com estatísticas.

Passar um nome de arquivo para o `duckdb` abre (ou cria) um banco persistente:

```sh
# 2.e.1
duckdb olist.duckdb <<'SQL'
CREATE OR REPLACE TABLE clientes   AS FROM 'dados/olist/olist_customers_dataset.csv';
CREATE OR REPLACE TABLE pedidos    AS FROM 'dados/olist/olist_orders_dataset.csv';
CREATE OR REPLACE TABLE itens      AS FROM 'dados/olist/olist_order_items_dataset.csv';
CREATE OR REPLACE TABLE pagamentos AS FROM 'dados/olist/olist_order_payments_dataset.csv';
CREATE OR REPLACE TABLE avaliacoes AS FROM 'dados/olist/olist_order_reviews_dataset.csv';
CREATE OR REPLACE TABLE produtos   AS FROM 'dados/olist/olist_products_dataset.csv';
CREATE OR REPLACE TABLE vendedores AS FROM 'dados/olist/olist_sellers_dataset.csv';
CREATE OR REPLACE TABLE categorias AS FROM 'dados/olist/product_category_name_translation.csv';
SELECT table_name, estimated_size AS linhas, column_count AS colunas
FROM duckdb_tables() ORDER BY table_name;
SQL

```

```
┌────────────┬────────┬─────────┐
│ table_name │ linhas │ colunas │
│  varchar   │ int64  │  int64  │
├────────────┼────────┼─────────┤
│ avaliacoes │  99224 │       7 │
│ categorias │     71 │       2 │
│ clientes   │  99441 │       5 │
│ itens      │ 112650 │       7 │
│ pagamentos │ 103886 │       5 │
│ pedidos    │  99441 │       8 │
│ produtos   │  32951 │       9 │
│ vendedores │   3095 │       4 │
└────────────┴────────┴─────────┘
```

`FROM arquivo` sem `SELECT *` é uma das abreviações do DuckDB: `FROM x` equivale a `SELECT * FROM x`. Compare os tamanhos:

```sh
# 2.e.2
du -ch dados/olist/*.csv --exclude=olist_geolocation_dataset.csv | tail -1
ls -lh olist.duckdb

```

```
62M	total
-rw-r--r-- 1 barbosa barbosa 27M Dec  6 11:46 olist.duckdb
```

Os oito CSVs somam 62 MB; o banco com as mesmas oito tabelas, menos da metade, mesmo com os identificadores de 32 caracteres, que quase não comprimem. A diferença é **compressão colunar**, assunto da seção 5. O arquivo `olist.duckdb` aparece no explorador de arquivos do code-server; ele é o banco inteiro — tabelas, índices e metadados —, e pode ser copiado para outra máquina como qualquer arquivo.

### 2.f. O que você deve conseguir explicar

- Como o DuckDB consegue consultar um CSV sem `CREATE TABLE`, e qual é o risco da detecção automática de tipos.
- A diferença entre rodar `duckdb` sem argumentos e `duckdb olist.duckdb`.
- Por que vale a pena carregar os dados num arquivo `.duckdb` quando a análise vai além da exploração.

**→ Próxima seção.** A base da Olist é pequena. Para entender por que formato de arquivo importa, é preciso volume.

---

## 3. Do CSV ao Parquet

### 3.a. Fabricando volume

Cada item do histórico sintético é a cópia de um **item real** da Olist (produto, vendedor, preço e frete), atribuída a um **cliente real** sorteado (de onde vem o estado) e a uma **data** sorteada entre 2017 e 2025. O sorteio usa `hash()` sobre o número da linha, e não `random()`: assim, o mesmo comando gera exatamente os mesmos dados em qualquer máquina, e os resultados deste roteiro batem com os seus.

`.timer on` faz o DuckDB mostrar quanto tempo cada comando levou.

```sh
# 3.a.1
mkdir -p dados/historico
duckdb <<'SQL'
.timer on
COPY (
    WITH itens AS (
        SELECT row_number() OVER (ORDER BY order_id, order_item_id) - 1 AS n,
               product_id, seller_id, price, freight_value
        FROM 'dados/olist/olist_order_items_dataset.csv'),
    clientes AS (
        SELECT row_number() OVER (ORDER BY customer_id) - 1 AS n, customer_state
        FROM 'dados/olist/olist_customers_dataset.csv'),
    produtos AS (
        SELECT product_id, product_category_name
        FROM 'dados/olist/olist_products_dataset.csv')
    SELECT g.i AS id_item,
           TIMESTAMP '2017-01-01' + to_seconds((hash(g.i, 'data') % 283996800)::BIGINT) AS data_pedido,
           clientes.customer_state AS uf,
           coalesce(produtos.product_category_name, 'sem_categoria') AS categoria,
           itens.seller_id AS id_vendedor,
           itens.price::DECIMAL(10,2) AS preco,
           itens.freight_value::DECIMAL(10,2) AS frete
    FROM range(10000000) g(i)
    JOIN itens    ON itens.n    = hash(g.i, 'item')    % 112650
    JOIN clientes ON clientes.n = hash(g.i, 'cliente') % 99441
    LEFT JOIN produtos USING (product_id)
) TO 'dados/historico/itens.csv';
SQL
ls -lh dados/historico/

```

```
Run Time (s): real 5.944 user 5.652674 sys 0.429971
total 877M
-rw-r--r-- 1 barbosa barbosa 877M Dec  6 11:46 itens.csv
```

Dez milhões de linhas num CSV de quase 1 GB. Os preços são `DECIMAL(10,2)`, e não `DOUBLE`: dinheiro tem duas casas decimais exatas, e uma soma de `DOUBLE` feita em paralelo pode variar na última casa conforme a ordem em que as parcelas são somadas.

### 3.b. CSV para Parquet

**Parquet** é o formato de arquivo padrão dos data lakes. Diferente do CSV, ele é **binário**, **tipado**, **comprimido** e **colunar**: os valores de cada coluna ficam juntos no arquivo. Converter é um `COPY`. Antes, um detalhe: o CSV não guarda tipos. Ao reler o arquivo, o DuckDB vai detectar `preco` e `frete` como `DOUBLE`, porque nada no texto diz que eram `DECIMAL(10,2)`. Por isso a leitura informa os dois tipos com `read_csv(..., types = ...)`:

```sh
# 3.b.1
duckdb <<'SQL'
.timer on
COPY (FROM read_csv('dados/historico/itens.csv',
                    types = {'preco': 'DECIMAL(10,2)', 'frete': 'DECIMAL(10,2)'}))
TO 'dados/historico/itens.parquet';
SQL
ls -lh dados/historico/

```

```
Run Time (s): real 3.265 user 5.667944 sys 0.474881
total 1.1G
-rw-r--r-- 1 barbosa barbosa 877M Dec  6 11:46 itens.csv
-rw-r--r-- 1 barbosa barbosa 187M Dec  6 11:46 itens.parquet
```

O mesmo conteúdo, em cerca de um quinto do espaço, e agora com os tipos gravados no próprio arquivo.

### 3.c. A mesma pergunta, dois formatos

Qual o faturamento de cada estado? Primeiro sobre o CSV, depois sobre o Parquet:

```sh
# 3.c.1
duckdb <<'SQL'
.timer on
SELECT uf, sum(preco) AS faturamento
FROM read_csv('dados/historico/itens.csv', types = {'preco': 'DECIMAL(10,2)'})
GROUP BY uf ORDER BY faturamento DESC LIMIT 3;
SQL

```

```
┌─────────┬───────────────┐
│   uf    │  faturamento  │
│ varchar │ decimal(38,2) │
├─────────┼───────────────┤
│ SP      │  506550589.01 │
│ RJ      │  155799791.67 │
│ MG      │  141084338.02 │
└─────────┴───────────────┘
Run Time (s): real 1.052 user 1.849982 sys 0.158650
```

```sh
# 3.c.2
duckdb <<'SQL'
.timer on
SELECT uf, sum(preco) AS faturamento
FROM 'dados/historico/itens.parquet'
GROUP BY uf ORDER BY faturamento DESC LIMIT 3;
SQL

```

```
┌─────────┬───────────────┐
│   uf    │  faturamento  │
│ varchar │ decimal(38,2) │
├─────────┼───────────────┤
│ SP      │  506550589.01 │
│ RJ      │  155799791.67 │
│ MG      │  141084338.02 │
└─────────┴───────────────┘
Run Time (s): real 0.039 user 0.061038 sys 0.011922
```

Mesma resposta, até o centavo, numa fração do tempo. Três razões:

1. **Só as colunas necessárias.** A consulta usa duas das sete colunas. No Parquet, cada coluna é um bloco separado do arquivo, e o DuckDB lê só esses dois blocos (*projection pushdown*). No CSV, cada linha precisa ser lida inteira para achar onde começa a coluna seguinte.
2. **Sem conversão de texto.** No CSV, `"129.90"` precisa ser interpretado como número a cada leitura. No Parquet, o número já está gravado como número.
3. **Menos bytes.** Os dados comprimidos ocupam menos disco e menos memória.

### 3.d. Por dentro do arquivo Parquet

Um arquivo Parquet é dividido em **row groups** (grupos de linhas). Dentro de cada um, cada coluna fica num **column chunk** próprio, comprimido, acompanhado de estatísticas: o menor e o maior valor, e a quantidade de nulos. O rodapé do arquivo guarda o índice de tudo isso.

![Anatomia de um arquivo Parquet: o arquivo dividido em row groups; dentro de cada row group, um column chunk por coluna (id_item, data_pedido, uf, preco...); cada chunk com seus valores comprimidos e as estatísticas min e max; no fim do arquivo, o rodapé com o esquema e a localização e as estatísticas de cada chunk](diagramas/03a-anatomia-parquet.svg)

A função `parquet_metadata` lê esse rodapé sem ler os dados:

```sh
# 3.d.1
duckdb -c "
SELECT count(DISTINCT row_group_id) AS row_groups,
       max(row_group_num_rows)      AS linhas_por_row_group
FROM parquet_metadata('dados/historico/itens.parquet')"

```

```
┌────────────┬──────────────────────┐
│ row_groups │ linhas_por_row_group │
│   int64    │        int64         │
├────────────┼──────────────────────┤
│         81 │               124841 │
└────────────┴──────────────────────┘
```

```sh
# 3.d.2
duckdb -c "
SELECT path_in_schema AS coluna,
       any_value(type) AS tipo_fisico,
       any_value(compression) AS compressao,
       format_bytes(sum(total_uncompressed_size)::BIGINT) AS sem_compressao,
       format_bytes(sum(total_compressed_size)::BIGINT)   AS comprimido
FROM parquet_metadata('dados/historico/itens.parquet')
GROUP BY ALL ORDER BY sum(total_compressed_size) DESC"

```

```
┌─────────────┬─────────────┬────────────┬────────────────┬────────────┐
│   coluna    │ tipo_fisico │ compressao │ sem_compressao │ comprimido │
│   varchar   │   varchar   │  varchar   │    varchar     │  varchar   │
├─────────────┼─────────────┼────────────┼────────────────┼────────────┤
│ data_pedido │ INT64       │ SNAPPY     │ 76.2 MiB       │ 75.8 MiB   │
│ id_item     │ INT64       │ SNAPPY     │ 76.2 MiB       │ 38.1 MiB   │
│ id_vendedor │ BYTE_ARRAY  │ SNAPPY     │ 22.3 MiB       │ 21.5 MiB   │
│ frete       │ INT64       │ SNAPPY     │ 19.3 MiB       │ 17.4 MiB   │
│ preco       │ INT64       │ SNAPPY     │ 18.6 MiB       │ 17.2 MiB   │
│ categoria   │ BYTE_ARRAY  │ SNAPPY     │ 8.5 MiB        │ 8.4 MiB    │
│ uf          │ BYTE_ARRAY  │ SNAPPY     │ 6.0 MiB        │ 6.0 MiB    │
└─────────────┴─────────────┴────────────┴────────────────┴────────────┘
```

Três coisas para reparar:

- **`uf`** ocupa 6 MiB. Dez milhões de siglas como texto seriam dezenas de megabytes; o Parquet guarda um **dicionário** com os 27 valores e, em cada linha, só o número da entrada, com poucos bits. Essa codificação já vale antes do compressor (`SNAPPY`), por isso as duas colunas de tamanho são parecidas.
- **`data_pedido`** quase não comprime: são datas sorteadas, sem ordem, todas diferentes. Oito bytes por linha, e o compressor não acha padrão.
- **`preco` e `frete`** têm tipo físico `INT64`: um `DECIMAL(10,2)` é gravado como um inteiro de centavos. O tipo lógico, `DECIMAL(10,2)`, fica no esquema do arquivo.

Agora as estatísticas de `data_pedido` nos três primeiros row groups:

```sh
# 3.d.3
duckdb -c "
SELECT row_group_id, stats_min, stats_max
FROM parquet_metadata('dados/historico/itens.parquet')
WHERE path_in_schema = 'data_pedido' AND row_group_id < 3"

```

```
┌──────────────┬─────────────────────┬─────────────────────┐
│ row_group_id │      stats_min      │      stats_max      │
│    int64     │       varchar       │       varchar       │
├──────────────┼─────────────────────┼─────────────────────┤
│            0 │ 2017-01-01 00:20:03 │ 2025-12-31 23:53:11 │
│            1 │ 2017-01-01 03:22:20 │ 2025-12-31 23:02:03 │
│            2 │ 2017-01-01 00:31:13 │ 2025-12-31 23:44:41 │
└──────────────┴─────────────────────┴─────────────────────┘
```

Cada row group tem datas de 2017 a 2025. Guarde isso.

### 3.e. Pushdown: ler menos

Uma consulta sobre dezembro de 2025. `EXPLAIN ANALYZE` executa a consulta e mostra o plano com o que de fato aconteceu:

```sh
# 3.e.1
duckdb -c "
EXPLAIN ANALYZE
SELECT sum(preco) FROM 'dados/historico/itens.parquet'
WHERE data_pedido >= '2025-12-01'"

```

```
╭─ Summary ───────────╮
│ Total Time: 0.0557s │
│ Data Read: 127.7 MB │
╰─────────────────────╯
╭─ Ungrouped Aggregate ───────────────────────────╮
│ Aggregates: sum(#0)                             │
│ 1 row                                       0µs │
╰────────────────────────┒┎───────────────────────╯
╭─ Projection ───────────┚┖───────────────────────╮
│ Projections: preco                              │
│ 94,249 rows                                 0µs │
╰────────────────────────┒┎───────────────────────╯
╭─ Table Scan ───────────┚┖───────────────────────╮
│ Function: PARQUET_SCAN                          │
│ Projections: preco                              │
│ Filters:                                        │
│ data_pedido >= '2025-12-01 00:00:00'::TIMESTAMP │
│ Total Files Read: 1                             │
│ Filename(s):                                    │
│ dados/historico/itens.parquet                   │
│ Row Groups Scanned: 81 / 81                     │
│ 94,249 rows                              90.0ms │
╰─────────────────────────────────────────────────╯
```

Leia o plano de baixo para cima. No `Table Scan`:

- `Projections: preco` e `Filters: data_pedido >= ...`: o filtro foi **empurrado para dentro da leitura** (*filter pushdown*) — o leitor de Parquet já descarta as linhas fora do período, em vez de entregá-las para um filtro depois.
- `Row Groups Scanned`: mesmo assim, ele precisou abrir **todos** os row groups do arquivo. Pelas estatísticas da seção 3.d, qualquer um deles pode ter uma data de dezembro de 2025.

O DuckDB só pode pular um row group se o `max` dele for anterior a `2025-12-01`. Para isso, as datas próximas precisam estar juntas no arquivo. Grave uma versão **ordenada** por data:

```sh
# 3.e.2
duckdb <<'SQL'
.timer on
COPY (FROM 'dados/historico/itens.parquet' ORDER BY data_pedido)
TO 'dados/historico/itens_ordenado.parquet';
SQL

```

```
Run Time (s): real 2.925 user 4.953564 sys 0.677023
```

```sh
# 3.e.3
duckdb -c "
SELECT row_group_id, stats_min, stats_max
FROM parquet_metadata('dados/historico/itens_ordenado.parquet')
WHERE path_in_schema = 'data_pedido' AND row_group_id < 3"

```

```
┌──────────────┬─────────────────────┬─────────────────────┐
│ row_group_id │      stats_min      │      stats_max      │
│    int64     │       varchar       │       varchar       │
├──────────────┼─────────────────────┼─────────────────────┤
│            0 │ 2017-01-01 00:00:02 │ 2017-02-10 11:57:17 │
│            1 │ 2017-02-10 11:57:30 │ 2017-03-23 02:00:57 │
│            2 │ 2017-03-23 02:01:29 │ 2017-05-02 16:51:23 │
└──────────────┴─────────────────────┴─────────────────────┘
```

Agora cada row group cobre umas poucas semanas. A mesma consulta:

```sh
# 3.e.4
duckdb -c "
EXPLAIN ANALYZE
SELECT sum(preco) FROM 'dados/historico/itens_ordenado.parquet'
WHERE data_pedido >= '2025-12-01'"

```

```
╭─ Summary ───────────╮
│ Total Time: 0.0072s │
│ Data Read:   1.6 MB │
╰─────────────────────╯
╭─ Ungrouped Aggregate ───────────────────────────╮
│ Aggregates: sum(#0)                             │
│ 1 row                                       0µs │
╰────────────────────────┒┎───────────────────────╯
╭─ Projection ───────────┚┖───────────────────────╮
│ Projections: preco                              │
│ 94,249 rows                                 0µs │
╰────────────────────────┒┎───────────────────────╯
╭─ Table Scan ───────────┚┖───────────────────────╮
│ Function: PARQUET_SCAN                          │
│ Projections: preco                              │
│ Filters:                                        │
│ data_pedido >= '2025-12-01 00:00:00'::TIMESTAMP │
│ Total Files Read: 1                             │
│ Filename(s):                                    │
│ dados/historico/itens_ordenado.parquet          │
│ Row Groups Scanned: 2 / 82                      │
│ 94,249 rows                                 0µs │
╰─────────────────────────────────────────────────╯
```

`Row Groups Scanned: 2 / 82`, e `Data Read` caiu de cerca de cem megabytes para menos de dois. Mesmo arquivo, mesmos dados, mesma consulta: a única diferença é a **ordem física** das linhas. As estatísticas por row group funcionam como um índice gratuito, mas só ajudam se os dados estiverem agrupados pela coluna filtrada. Escolher por qual coluna ordenar ao gravar é uma decisão de modelagem.

### 3.f. Particionamento no estilo Hive

A outra forma de pular dados é separá-los em **arquivos diferentes**, um diretório por valor de uma coluna. É o particionamento no estilo **Hive**, usado por Spark, Athena, Trino e quase todo data lake:

```sh
# 3.f.1
duckdb <<'SQL'
.timer on
COPY (SELECT *, year(data_pedido) AS ano, month(data_pedido) AS mes
      FROM 'dados/historico/itens_ordenado.parquet')
TO 'dados/historico/particionado' (FORMAT parquet, PARTITION_BY (ano, mes));
SQL
tree -d dados/historico/particionado | head -8
ls dados/historico/particionado/ano=2025/mes=12/

```

```
Run Time (s): real 2.468 user 4.250474 sys 0.668885
dados/historico/particionado
├── ano=2017
│   ├── mes=1
│   ├── mes=10
│   ├── mes=11
│   ├── mes=12
│   ├── mes=2
│   ├── mes=3
data_0.parquet
```

![Particionamento Hive: a pasta particionado contém uma subpasta por ano (ano=2017 ... ano=2025), cada uma com uma subpasta por mês (mes=1 ... mes=12) e, dentro dela, os arquivos Parquet; uma consulta com WHERE ano = 2025 AND mes = 12 abre só a pasta ano=2025/mes=12; as demais nem são listadas](diagramas/03b-particionamento-hive.svg)

O valor da partição fica no **nome do diretório** (`ano=2025/mes=12`), e não dentro do arquivo. Ao ler com `hive_partitioning`, o DuckDB transforma os nomes em colunas e usa o `WHERE` para escolher os arquivos antes de abri-los:

```sh
# 3.f.2
duckdb -c "
EXPLAIN ANALYZE
SELECT sum(preco)
FROM read_parquet('dados/historico/particionado/**/*.parquet', hive_partitioning = true)
WHERE ano = 2025 AND mes = 12"

```

```
╭─ Summary ───────────╮
│ Total Time: 0.0101s │
│ Data Read: 207.1 kB │
╰─────────────────────╯
╭─ Ungrouped Aggregate ───────────────────────────────────────╮
│ Aggregates: sum(#0)                                         │
│ 1 row                                                   0µs │
╰──────────────────────────────┒┎─────────────────────────────╯
╭─ Projection ─────────────────┚┖─────────────────────────────╮
│ Projections: preco                                          │
│ 94,249 rows                                             0µs │
╰──────────────────────────────┒┎─────────────────────────────╯
╭─ Table Scan ─────────────────┚┖─────────────────────────────╮
│ Function: READ_PARQUET                                      │
│ Projections: preco                                          │
│ File Filters: (ano = 2025)(mes = 12)                        │
│ Scanning Files: 1/108                                       │
│ Total Files Read: 1                                         │
│ Filename(s):                                                │
│ dados/historico/particionado/ano=2025/mes=12/data_0.parquet │
│ Row Groups Scanned: 1 / 1                                   │
│ 94,249 rows                                             0µs │
╰─────────────────────────────────────────────────────────────╯
```

`Scanning Files: 1/108`: dos 108 arquivos (9 anos × 12 meses), um foi aberto. O padrão `**/*.parquet` é um *glob*: qualquer arquivo Parquet em qualquer subdiretório.

> **Atenção!** Particionar demais é um erro comum. Cada arquivo tem custo fixo de abertura e de metadados, e em object storage cada um é uma requisição HTTP. Partições com poucos megabytes cada — por dia, por cliente, por produto — tornam a leitura **mais lenta**. A regra prática é particionar pela coluna que aparece em quase todo filtro, com partições de dezenas a centenas de megabytes, e deixar o resto para a ordenação e as estatísticas da seção 3.e.

### 3.g. O que você deve conseguir explicar

- Por que a mesma consulta é muito mais rápida em Parquet do que em CSV — as três razões.
- O que são row group, column chunk e estatísticas min/max, e onde ficam no arquivo.
- A diferença entre *projection pushdown* e *filter pushdown*.
- Por que ordenar os dados antes de gravar fez `Row Groups Scanned` cair de todos para 2.
- A diferença entre pular row groups (estatísticas) e pular arquivos (partições), e o risco de particionar demais.

**→ Próxima seção.** Os formatos estão resolvidos. Agora as perguntas do negócio, sobre a base real.

---

## 4. SQL analítico

O SQL do DuckDB é o SQL padrão com algumas **abreviações** que tornam consultas analíticas mais curtas. Elas aparecem ao longo desta seção, sempre sobre o banco `olist.duckdb` da seção 2.

### 4.a. Uma tabela de vendas

As perguntas desta seção cruzam pedidos, itens, clientes e produtos. Em vez de repetir os `JOIN`s em cada uma, crie uma tabela larga, um item vendido por linha:

```sh
# 4.a.1
duckdb olist.duckdb <<'SQL'
CREATE OR REPLACE TABLE vendas AS
SELECT p.order_id                      AS id_pedido,
       p.order_purchase_timestamp      AS data_compra,
       p.order_delivered_customer_date AS data_entrega,
       p.order_estimated_delivery_date AS data_prevista,
       c.customer_state                AS uf,
       c.customer_city                 AS cidade,
       coalesce(pr.product_category_name, 'sem_categoria') AS categoria,
       i.seller_id                     AS id_vendedor,
       i.price::DECIMAL(10,2)          AS preco,
       i.freight_value::DECIMAL(10,2)  AS frete
FROM pedidos p
JOIN itens i         USING (order_id)
JOIN clientes c      USING (customer_id)
LEFT JOIN produtos pr USING (product_id)
WHERE p.order_status = 'delivered';
SELECT count(*) AS itens, count(DISTINCT id_pedido) AS pedidos FROM vendas;
SQL

```

```
┌────────┬─────────┐
│ itens  │ pedidos │
│ int64  │  int64  │
├────────┼─────────┤
│ 110197 │   96478 │
└────────┴─────────┘
```

Só pedidos entregues: um pedido cancelado não é venda.

### 4.b. Faturamento por estado

```sh
# 4.b.1
duckdb olist.duckdb <<'SQL'
SELECT uf,
       sum(preco) AS faturamento,
       round(100 * sum(preco) / sum(sum(preco)) OVER (), 1) AS pct
FROM vendas
GROUP BY ALL
ORDER BY faturamento DESC
LIMIT 5;
SQL

```

```
┌─────────┬───────────────┬────────┐
│   uf    │  faturamento  │  pct   │
│ varchar │ decimal(38,2) │ double │
├─────────┼───────────────┼────────┤
│ SP      │    5067633.16 │   38.3 │
│ RJ      │    1759651.13 │   13.3 │
│ MG      │    1552481.83 │   11.7 │
│ RS      │     728897.47 │    5.5 │
│ PR      │     666063.51 │    5.0 │
└─────────┴───────────────┴────────┘
```

Duas novidades:

- `GROUP BY ALL` agrupa por todas as colunas do `SELECT` que não são agregações. Menos repetição, e nenhum erro de esquecer uma coluna.
- `sum(sum(preco)) OVER ()` é uma **função de janela** sobre o resultado agregado: a soma de todos os faturamentos, para calcular o percentual de cada estado. São Paulo, sozinho, responde por mais de um terço.

### 4.c. As três categorias que mais vendem em cada estado

"As N maiores de cada grupo" é uma das perguntas analíticas mais comuns. Com SQL padrão, ela pede uma subconsulta. Com `QUALIFY`, que filtra pelo resultado de uma função de janela como o `HAVING` filtra pelo de uma agregação, cabe num `SELECT`:

```sh
# 4.c.1
duckdb olist.duckdb <<'SQL'
SELECT uf, categoria, sum(preco) AS faturamento,
       rank() OVER (PARTITION BY uf ORDER BY sum(preco) DESC) AS posicao
FROM vendas
WHERE uf IN ('SP', 'RJ', 'BA')
GROUP BY uf, categoria
QUALIFY posicao <= 3
ORDER BY uf, posicao;
SQL

```

```
┌─────────┬────────────────────┬───────────────┬─────────┐
│   uf    │     categoria      │  faturamento  │ posicao │
│ varchar │      varchar       │ decimal(38,2) │  int64  │
├─────────┼────────────────────┼───────────────┼─────────┤
│ BA      │ beleza_saude       │      49955.12 │       1 │
│ BA      │ relogios_presentes │      45631.52 │       2 │
│ BA      │ esporte_lazer      │      37010.06 │       3 │
│ RJ      │ relogios_presentes │     174895.01 │       1 │
│ RJ      │ cama_mesa_banho    │     144251.79 │       2 │
│ RJ      │ beleza_saude       │     140236.35 │       3 │
│ SP      │ cama_mesa_banho    │     472238.07 │       1 │
│ SP      │ beleza_saude       │     453916.48 │       2 │
│ SP      │ relogios_presentes │     421546.60 │       3 │
└─────────┴────────────────────┴───────────────┴─────────┘
```

> Aqui o agrupamento é explícito, `GROUP BY uf, categoria`: no DuckDB 2.0, `QUALIFY` ainda não combina com `GROUP BY ALL`, e o erro diz isso com todas as letras.

### 4.d. Evolução mensal

Quanto a loja faturou em cada mês de 2018, e quanto variou em relação ao mês anterior? `date_trunc` corta a data no mês, e `lag` busca o valor da linha anterior:

```sh
# 4.d.1
duckdb olist.duckdb <<'SQL'
SELECT date_trunc('month', data_compra)::DATE AS mes,
       sum(preco) AS faturamento,
       round(100 * (sum(preco) / lag(sum(preco)) OVER (ORDER BY mes) - 1), 1) AS variacao_pct
FROM vendas
WHERE data_compra >= '2017-12-01' AND data_compra < '2018-09-01'
GROUP BY mes
ORDER BY mes;
SQL

```

```
┌────────────┬───────────────┬──────────────┐
│    mes     │  faturamento  │ variacao_pct │
│    date    │ decimal(38,2) │    double    │
├────────────┼───────────────┼──────────────┤
│ 2017-12-01 │     726033.19 │         NULL │
│ 2018-01-01 │     924645.00 │         27.4 │
│ 2018-02-01 │     826437.13 │        -10.6 │
│ 2018-03-01 │     953356.25 │         15.4 │
│ 2018-04-01 │     973534.09 │          2.1 │
│ 2018-05-01 │     977544.69 │          0.4 │
│ 2018-06-01 │     856077.86 │        -12.4 │
│ 2018-07-01 │     867953.46 │          1.4 │
│ 2018-08-01 │     838576.64 │         -3.4 │
└────────────┴───────────────┴──────────────┘
```

A primeira linha não tem variação (`NULL`): não há mês anterior dentro do filtro. Foi por isso que o filtro começa em dezembro de 2017. Repare que o `GROUP BY` usa o apelido `mes`, definido no próprio `SELECT`, e que `lag(sum(preco))` aplica a janela sobre o resultado já agregado.

### 4.e. `PIVOT`: linhas viram colunas

Como os clientes pagam, ano a ano? A resposta natural é uma tabela cruzada, com um ano por coluna. `PIVOT` transforma os valores distintos de uma coluna em colunas:

```sh
# 4.e.1
duckdb olist.duckdb <<'SQL'
PIVOT (
    SELECT pg.payment_type AS forma, year(p.order_purchase_timestamp) AS ano
    FROM pagamentos pg JOIN pedidos p USING (order_id)
)
ON ano
USING count(*)
ORDER BY forma;
SQL

```

```
┌─────────────┬───────┬───────┬───────┐
│    forma    │ 2016  │ 2017  │ 2018  │
│   varchar   │ int64 │ int64 │ int64 │
├─────────────┼───────┼───────┼───────┤
│ boleto      │    63 │  9508 │ 10213 │
│ credit_card │   258 │ 34568 │ 41969 │
│ debit_card  │     2 │   422 │  1105 │
│ not_defined │     0 │     0 │     3 │
│ voucher     │    23 │  3027 │  2725 │
└─────────────┴───────┴───────┴───────┘
```

Não foi preciso dizer quais anos existem: o DuckDB descobriu os valores distintos de `ano` e criou uma coluna para cada. O caminho inverso, colunas virando linhas, é o `UNPIVOT`.

### 4.f. O atraso derruba a nota?

A pergunta mais interessante da base. Cada pedido entregue tem a data prevista, a data real e, em geral, uma avaliação de 1 a 5:

```sh
# 4.f.1
duckdb olist.duckdb <<'SQL'
WITH entregas AS (
    SELECT order_id,
           date_diff('day', order_estimated_delivery_date, order_delivered_customer_date) AS dias_atraso
    FROM pedidos
    WHERE order_status = 'delivered' AND order_delivered_customer_date IS NOT NULL
),
notas AS (
    SELECT order_id, avg(review_score) AS nota
    FROM avaliacoes GROUP BY ALL
)
SELECT CASE
           WHEN dias_atraso <= 0  THEN '1. no prazo'
           WHEN dias_atraso <= 7  THEN '2. até 7 dias de atraso'
           WHEN dias_atraso <= 30 THEN '3. de 8 a 30 dias'
           ELSE                        '4. mais de 30 dias'
       END AS entrega,
       count(*)            AS pedidos,
       round(avg(nota), 2) AS nota_media
FROM entregas JOIN notas USING (order_id)
GROUP BY ALL
ORDER BY entrega;
SQL

```

```
┌─────────────────────────┬─────────┬────────────┐
│         entrega         │ pedidos │ nota_media │
│         varchar         │  int64  │   double   │
├─────────────────────────┼─────────┼────────────┤
│ 1. no prazo             │   89443 │       4.29 │
│ 2. até 7 dias de atraso │    3600 │       2.72 │
│ 3. de 8 a 30 dias       │    2452 │       1.65 │
│ 4. mais de 30 dias      │     329 │       2.06 │
└─────────────────────────┴─────────┴────────────┘
```

A nota média dos pedidos entregues no prazo é 4,29; com até uma semana de atraso, cai para 2,72; de uma semana a um mês, para 1,65. Para o negócio, isso diz que a logística pesa mais na satisfação do que quase qualquer outra coisa — e foi uma consulta de vinte linhas, sem sair do terminal.

> Por que `avg(review_score)` por pedido em `notas`? Porque alguns pedidos têm mais de uma avaliação. Sem agrupar antes, o `JOIN` multiplicaria esses pedidos e distorceria a média. Confira com `SELECT count(*), count(DISTINCT order_id) FROM avaliacoes`.

### 4.g. Mais abreviações do DuckDB

Três que aparecem bastante:

```sh
# 4.g.1
duckdb olist.duckdb <<'SQL'
-- EXCLUDE: todas as colunas menos estas
SELECT * EXCLUDE (id_pedido, id_vendedor, data_entrega, data_prevista) FROM vendas LIMIT 2;
-- COLUMNS: aplica a mesma expressão a várias colunas, escolhidas por expressão regular
SELECT max(COLUMNS('data_.*')) FROM vendas;
-- ORDER BY ALL: ordena por todas as colunas, da esquerda para a direita
SELECT uf, categoria FROM vendas WHERE uf = 'AC' GROUP BY ALL ORDER BY ALL LIMIT 3;
SQL

```

```
┌─────────────────────┬─────────┬───────────────────────┬────────────┬───────────────┬───────────────┐
│     data_compra     │   uf    │        cidade         │ categoria  │     preco     │     frete     │
│      timestamp      │ varchar │        varchar        │  varchar   │ decimal(10,2) │ decimal(10,2) │
├─────────────────────┼─────────┼───────────────────────┼────────────┼───────────────┼───────────────┤
│ 2017-09-13 08:59:02 │ RJ      │ campos dos goytacazes │ cool_stuff │         58.90 │         13.29 │
│ 2017-04-26 10:53:06 │ SP      │ santa fe do sul       │ pet_shop   │        239.90 │         19.93 │
└─────────────────────┴─────────┴───────────────────────┴────────────┴───────────────┴───────────────┘
┌─────────────────────┬─────────────────────┬─────────────────────┐
│     data_compra     │    data_entrega     │    data_prevista    │
│      timestamp      │      timestamp      │      timestamp      │
├─────────────────────┼─────────────────────┼─────────────────────┤
│ 2018-08-29 15:00:37 │ 2018-10-17 13:22:46 │ 2018-10-25 00:00:00 │
└─────────────────────┴─────────────────────┴─────────────────────┘
┌─────────┬──────────────────┐
│   uf    │    categoria     │
│ varchar │     varchar      │
├─────────┼──────────────────┤
│ AC      │ artigos_de_natal │
│ AC      │ automotivo       │
│ AC      │ bebes            │
└─────────┴──────────────────┘
```

### 4.h. O que você deve conseguir explicar

- O que `GROUP BY ALL` faz, e por que evita um tipo comum de erro.
- A diferença entre `WHERE`, `HAVING` e `QUALIFY`, e quando cada um é avaliado.
- Como `lag()` e `sum() OVER ()` usam outras linhas do resultado sem um `JOIN`.
- Por que a consulta de 4.f agrupa as avaliações por pedido antes do `JOIN`.

**→ Próxima seção.** As consultas foram rápidas. O que o DuckDB faz por dentro para isso?

---

## 5. Por dentro do motor

### 5.a. Colunar e vetorizado

Um banco **orientado a linhas** (PostgreSQL, MySQL) guarda cada registro inteiro num lugar: ótimo para buscar ou alterar um pedido, ruim para somar uma coluna de dez milhões de linhas, porque cada linha lida traz junto as colunas que não interessam.

Um banco **colunar** guarda os valores de cada coluna juntos. Somar `preco` é ler um bloco contínuo de números, e nada mais. E valores parecidos lado a lado comprimem muito melhor — você viu isso no Parquet.

![À esquerda, armazenamento por linha: cada página contém registros inteiros, e somar a coluna preço obriga a ler todas as colunas. À direita, armazenamento por coluna: um bloco por coluna, e a soma lê só o bloco de preço. Embaixo, a execução: o modelo tupla a tupla passa uma linha por vez entre os operadores, enquanto o vetorizado passa vetores de 2.048 valores, que cabem no cache do processador](diagramas/05a-linha-vs-coluna-vetorizacao.svg)

O segundo ingrediente é a **execução vetorizada**. Em vez de processar uma linha por vez, cada operador (filtro, soma, junção) recebe um **vetor** de 2.048 valores de uma coluna, processa todos num laço curto e passa o vetor adiante. O vetor cabe no cache do processador, o laço é simples o bastante para o compilador usar instruções SIMD (uma instrução, vários valores), e o custo de chamar o operador é dividido por 2.048. A técnica foi criada no CWI, no projeto MonetDB/X100, e é a base de quase todo motor analítico moderno — DuckDB, ClickHouse, Snowflake, DataFusion, o Photon do Databricks.

### 5.b. A tabela grande dentro do banco

Carregue o histórico sintético no `olist.duckdb`:

```sh
# 5.b.1
duckdb olist.duckdb <<'SQL'
.timer on
CREATE OR REPLACE TABLE historico AS FROM 'dados/historico/itens_ordenado.parquet';
SQL
ls -lh olist.duckdb

```

```
Run Time (s): real 1.728 user 3.123807 sys 0.137864
-rw-r--r-- 1 barbosa barbosa 175M Dec  6 11:46 olist.duckdb
```

### 5.c. Compressão, coluna por coluna

O formato de armazenamento do DuckDB também é colunar, também é dividido em grupos de linhas (de 122.880 linhas cada) e escolhe, **para cada coluna de cada grupo**, o algoritmo de compressão que funciona melhor para aqueles valores. `pragma_storage_info` mostra o que foi escolhido:

```sh
# 5.c.1
duckdb olist.duckdb <<'SQL'
SELECT column_name AS coluna, compression AS compressao, count(*) AS segmentos
FROM pragma_storage_info('historico')
WHERE segment_type <> 'VALIDITY'
GROUP BY ALL
ORDER BY coluna, segmentos DESC;
SQL

```

```
┌─────────────┬────────────┬───────────┐
│   coluna    │ compressao │ segmentos │
│   varchar   │  varchar   │   int64   │
├─────────────┼────────────┼───────────┤
│ categoria   │ DICT_FSST  │        82 │
│ data_pedido │ BitPacking │       163 │
│ frete       │ BitPacking │        82 │
│ id_item     │ BitPacking │       163 │
│ id_vendedor │ DICT_FSST  │        82 │
│ preco       │ BitPacking │       163 │
│ uf          │ DICT_FSST  │        82 │
└─────────────┴────────────┴───────────┘
```

| Algoritmo | Para quê |
|---|---|
| **BitPacking** | inteiros, guardados com só os bits necessários; quando os valores são próximos entre si, como datas ordenadas, guarda a diferença em relação a um valor de referência, que cabe em ainda menos bits |
| **DICT_FSST** | texto: um dicionário dos valores distintos, e o FSST para comprimir as strings do próprio dicionário |

`preco` e `frete` são `DECIMAL(10,2)`, que o DuckDB guarda como inteiros de centavos: por isso também caem no BitPacking. Ninguém escolheu esses algoritmos: o DuckDB testa os candidatos ao gravar cada segmento e fica com o menor. Há outros, que aparecem com outros dados: **RLE** para valores repetidos em sequência, **Constant** quando o segmento inteiro tem um valor só, **ALP** para números de ponto flutuante (`DOUBLE`).

### 5.d. Paralelismo

O DuckDB usa todos os núcleos disponíveis. Ele divide a tabela em pedaços (*morsels*), e cada **thread** pega o próximo pedaço livre, processa e volta para pegar outro — assim, nenhum núcleo fica parado esperando um mais lento. A sua máquina tem dois:

```sh
# 5.d.1
duckdb -c "SELECT current_setting('threads') AS threads, current_setting('memory_limit') AS memoria"

```

```
┌─────────┬─────────┐
│ threads │ memoria │
│  int64  │ varchar │
├─────────┼─────────┤
│       2 │ 6.3 GiB │
└─────────┴─────────┘
```

![Execução paralela: a tabela dividida em morsels; cada morsel vai para a próxima thread livre (thread 1 ou thread 2), cada uma faz a varredura, o filtro e a agregação parcial do seu pedaço; no fim, as agregações parciais são combinadas num resultado só](diagramas/05b-execucao-paralela.svg)

Compare a mesma consulta com uma e com duas threads:

```sh
# 5.d.2
duckdb olist.duckdb <<'SQL'
.timer on
SET threads = 1;
SELECT categoria, count(DISTINCT id_vendedor) AS vendedores, sum(preco) AS faturamento
FROM historico GROUP BY ALL ORDER BY faturamento DESC LIMIT 3;
SET threads = 2;
SELECT categoria, count(DISTINCT id_vendedor) AS vendedores, sum(preco) AS faturamento
FROM historico GROUP BY ALL ORDER BY faturamento DESC LIMIT 3;
SQL

```

```
Run Time (s): real 0.000 user 0.000270 sys 0.000029
┌────────────────────┬────────────┬───────────────┐
│     categoria      │ vendedores │  faturamento  │
│      varchar       │   int64    │ decimal(38,2) │
├────────────────────┼────────────┼───────────────┤
│ beleza_saude       │        492 │  112092072.28 │
│ relogios_presentes │        101 │  106756492.50 │
│ cama_mesa_banho    │        196 │   92056813.00 │
└────────────────────┴────────────┴───────────────┘
Run Time (s): real 0.304 user 0.272745 sys 0.030979
Run Time (s): real 0.001 user 0.000899 sys 0.000000
┌────────────────────┬────────────┬───────────────┐
│     categoria      │ vendedores │  faturamento  │
│      varchar       │   int64    │ decimal(38,2) │
├────────────────────┼────────────┼───────────────┤
│ beleza_saude       │        492 │  112092072.28 │
│ relogios_presentes │        101 │  106756492.50 │
│ cama_mesa_banho    │        196 │   92056813.00 │
└────────────────────┴────────────┴───────────────┘
Run Time (s): real 0.143 user 0.280326 sys 0.002926
```

Com duas threads, o tempo `real` cai para cerca da metade, enquanto o `user` (a soma do tempo de CPU de todas as threads) fica parecido: o mesmo trabalho, dividido entre dois núcleos. Numa máquina com 32 núcleos, a mesma consulta usaria os 32, sem mudar uma linha.

### 5.e. Lendo um plano de execução

`EXPLAIN ANALYZE` numa consulta com filtro, junção e agregação: o faturamento de 2025 nos estados do Sudeste, com a lista de estados numa pequena tabela feita com `VALUES`:

```sh
# 5.e.1
duckdb olist.duckdb -c "
EXPLAIN ANALYZE
WITH sudeste(uf) AS (VALUES ('SP'), ('RJ'), ('MG'), ('ES'))
SELECT h.uf, count(*) AS itens, sum(h.preco) AS faturamento
FROM historico h JOIN sudeste s USING (uf)
WHERE h.data_pedido >= '2025-01-01'
GROUP BY ALL"

```

```
╭─ Summary ───────────╮
│ Total Time: 0.0171s │
│ Data Read:   7.0 MB │
╰─────────────────────╯
╭─ Projection ──────────────────────────────────────────────────────────╮
│ Projections:                                                          │
│ __internal_decompress_string(#0), #1, #2                              │
│ 4 rows                                                            0µs │
╰───────────────────────────────────┬───────────────────────────────────╯
╭─ Hash Group By ───────────────────┴───────────────────────────────────╮
│ Groups: #0                                                            │
│ Aggregates: count_star(), sum(#1)                                     │
│ 4 rows                                                         10.0ms │
╰───────────────────────────────────┒┎──────────────────────────────────╯
╭─ Projection ──────────────────────┚┖──────────────────────────────────╮
│ Projections: uf, preco                                                │
│ 762,055 rows                                                      0µs │
╰───────────────────────────────────┒┎──────────────────────────────────╯
╭─ Projection ──────────────────────┚┖──────────────────────────────────╮
│ Projections:                                                          │
│ __internal_compress_string_uinteger(#0), #1, #2                       │
│ 762,055 rows                                                      0µs │
╰───────────────────────────────────┒┎──────────────────────────────────╯
╭─ Hash Join ───────────────────────┚┖──────────────────────────────────╮
│ Join Type: INNER                                                      │
│ Conditions: uf = uf                                                   │
│ 762,055 rows                                                      0µs │
╰───────────────────────────────────┰┰──────────────────────────────────╯
                                    ┃┠────────────────────────────────────────────────╮
╭─ Table Scan ──────────────────────┚┖──────────────────────────────────╮  ╭─ Column Data Scan ─╮
│ Table: olist.main.historico                                           │  │ 4 rows         0µs │
│ Type: Sequential Scan                                                 │  ╰────────────────────╯
│ Projections: uf, preco                                                │
│ Filters:                                                              │
│ data_pedido >= '2025-01-01 00:00:00'::TIMESTAMP                       │
│ Dynamic Filters:                                                      │
│ optional: (uf IN ('SP', 'RJ', 'MG', 'ES')) AND optional: uf IN BF(uf) │
│ Row Groups Scanned: 10 / 82                                           │
│ 762,055 rows                                                   10.0ms │
╰───────────────────────────────────────────────────────────────────────╯
```

De baixo para cima:

- **`Table Scan`** de `historico`: o filtro de data foi para dentro da leitura e, como a tabela foi carregada a partir do Parquet ordenado por data, as estatísticas de cada grupo de linhas (*zonemaps*, o equivalente ao min/max do Parquet) eliminaram a maior parte deles: `Row Groups Scanned: 10 / 82`.
- **`Dynamic Filters`**: um filtro que não está na consulta. O DuckDB leu primeiro o lado pequeno da junção (`Column Data Scan`, os 4 estados) e empurrou para a leitura da tabela grande um filtro com esses valores, descartando os outros estados antes mesmo da junção.
- **`Hash Join`**: monta uma tabela hash com o lado menor e passa o maior por ela.
- **`Hash Group By`**: agrega por estado. As `Projection` com `compress_string` e `decompress_string` são uma otimização interna: o DuckDB troca a sigla do estado por um número durante o agrupamento e devolve o texto no fim.

A contagem de linhas em cada caixa mostra quanto cada etapa reduziu os dados. Quando uma consulta está lenta, é aqui que se descobre onde.

### 5.f. Quando os dados não cabem na memória

O DuckDB limita o uso de memória a 80% da RAM da máquina (`memory_limit`, que você viu em 5.d). Se uma operação precisar de mais — ordenar ou agrupar algo maior que a memória —, ele **transborda para o disco** (*spill*): grava partes intermediárias em arquivos temporários e continua.

Para ver isso com a sua tabela, reduza o limite para 200 MB e ordene os dez milhões de linhas, que ocupam bem mais do que isso descomprimidas:

```sh
# 5.f.1
duckdb olist.duckdb <<'SQL' &
.timer on
SET enable_progress_bar = false;
SET memory_limit = '200MB';
CREATE OR REPLACE TABLE historico_por_preco AS
SELECT * FROM historico ORDER BY preco DESC, id_item;
DROP TABLE historico_por_preco;
SQL
for i in 1 2 3; do sleep 1; du -sh olist.duckdb.tmp 2>/dev/null; done
wait
ls olist.duckdb.tmp

```

```
Run Time (s): real 0.000 user 0.000103 sys 0.000007
Run Time (s): real 0.000 user 0.000238 sys 0.000017
390M	olist.duckdb.tmp
751M	olist.duckdb.tmp
752M	olist.duckdb.tmp
Run Time (s): real 4.162 user 6.807261 sys 1.192997
Run Time (s): real 0.003 user 0.001769 sys 0.000135
ls: cannot access 'olist.duckdb.tmp': No such file or directory
```

O `&` no fim da primeira linha deixa o DuckDB trabalhando em segundo plano (sem a barra de progresso, que se misturaria com a saída do laço) enquanto o laço mede, a cada segundo, a pasta temporária ao lado do banco, `olist.duckdb.tmp`. Ela chega a centenas de megabytes — mais que o dobro do limite de memória — e, quando a ordenação termina, é apagada: o `ls` final não a encontra. A ordenação terminou, mais devagar do que terminaria em memória, mas terminou.

Agora o mesmo, num banco em memória e **sem** pasta temporária:

```sh
# 5.f.2
duckdb <<'SQL'
SET memory_limit = '200MB';
SET temp_directory = '';
CREATE TABLE historico_por_preco AS
SELECT * FROM 'dados/historico/itens_ordenado.parquet' ORDER BY preco DESC, id_item;
SQL

```

```
Out of Memory Error:
could not allocate block of size 256.0 KiB (190.7 MiB/190.7 MiB used)
Database is launched in in-memory mode and no temporary directory is specified.
Unused blocks cannot be offloaded to disk.

Launch the database with a persistent storage back-end
Or set SET temp_directory='/path/to/tmp.tmp'

Possible solutions:
* Reducing the number of threads (SET threads=X)
* Disabling insertion-order preservation (SET preserve_insertion_order=false)
* Increasing the memory limit (SET memory_limit='...GB')

See also https://duckdb.org/docs/current/guides/performance/how_to_tune_workloads
```

Sem ter para onde transbordar, a consulta falha, e a mensagem lista as saídas possíveis. É por isso que o DuckDB processa bases maiores que a memória da máquina: o limite real é o **disco**, não a RAM.

### 5.g. Um escritor por vez

O preço do modelo embutido aparece quando dois processos querem o mesmo arquivo. O comando abaixo deixa um processo Python com o `olist.duckdb` aberto para escrita por 10 segundos e, enquanto isso, tenta abrir o mesmo arquivo pela linha de comando:

```sh
# 5.g.1
python3 -c "import duckdb, time; con = duckdb.connect('olist.duckdb'); time.sleep(10)" &
sleep 3
duckdb olist.duckdb -c "SELECT count(*) FROM pedidos"
wait

```

```
IO Error:
Could not set lock on file "/home/barbosa/project/olist.duckdb": Conflicting lock is held in /usr/bin/python3.12 (PID 827). See also https://duckdb.org/docs/current/connect/concurrency
```

O arquivo está travado (*lock*) pelo processo que o abriu para escrita, e o erro diz qual é. Sem um servidor para coordenar, o DuckDB garante a consistência do arquivo do jeito mais simples: **um processo de cada vez**.

Leitores, porém, convivem. Abrindo os dois em modo somente leitura:

```sh
# 5.g.2
python3 -c "import duckdb, time; con = duckdb.connect('olist.duckdb', read_only=True); time.sleep(10)" &
sleep 3
duckdb -readonly olist.duckdb -c "SELECT count(*) FROM pedidos"
wait

```

```
┌──────────────┐
│ count_star() │
│    int64     │
├──────────────┤
│        99441 │
└──────────────┘
```

Dentro de **um** processo, várias threads podem ler e escrever ao mesmo tempo, com transações. O limite é entre processos. Na prática: um job escreve o arquivo, e depois vários leitores o consultam; ou os dados ficam em Parquet num bucket, que qualquer número de processos lê ao mesmo tempo — o caminho da Parte 3.

### 5.h. O que você deve conseguir explicar

- Por que um banco colunar é melhor para somar uma coluna, e pior para alterar um registro.
- O que é execução vetorizada, e por que vetores de 2.048 valores são mais rápidos que uma linha por vez.
- Por que cada coluna recebe um algoritmo de compressão diferente.
- O que muda no tempo `real` e no tempo `user` quando a consulta passa de uma para duas threads.
- O que o DuckDB faz quando uma operação não cabe no `memory_limit`, e o que acontece quando não há onde transbordar.
- Por que dois processos não podem escrever no mesmo arquivo `.duckdb`, e como contornar isso.

**→ Parte 3.** Até aqui o DuckDB foi um programa de terminal. Mas ele é, antes de tudo, uma biblioteca.

---

# Parte 3 — O DuckDB numa arquitetura

## 6. DuckDB no Python

### 6.a. Uma consulta, vários destinos

No Python, `import duckdb` e o banco está ali. `duckdb.sql()` devolve uma **relação**: uma consulta pronta, que só executa quando você pede o resultado, e que pode ser entregue em vários formatos.

```sh
# 6.a.1
python3 - <<'PY'
import duckdb

rel = duckdb.sql("""
    SELECT uf, count(*) AS itens, sum(preco) AS faturamento
    FROM 'dados/historico/itens_ordenado.parquet'
    GROUP BY ALL ORDER BY faturamento DESC LIMIT 3
""")

print(rel)                  # tabela formatada
print(rel.fetchall())       # lista de tuplas do Python
print(rel.df())             # DataFrame pandas
print(rel.pl())             # DataFrame Polars
PY

```

```
┌─────────┬─────────┬───────────────┐
│   uf    │  itens  │  faturamento  │
│ varchar │  int64  │ decimal(38,2) │
├─────────┼─────────┼───────────────┤
│ SP      │ 4197537 │  506550589.01 │
│ RJ      │ 1290222 │  155799791.67 │
│ MG      │ 1171705 │  141084338.02 │
└─────────┴─────────┴───────────────┘

[('SP', 4197537, Decimal('506550589.01')), ('RJ', 1290222, Decimal('155799791.67')), ('MG', 1171705, Decimal('141084338.02'))]
   uf    itens   faturamento
0  SP  4197537  5.065506e+08
1  RJ  1290222  1.557998e+08
2  MG  1171705  1.410843e+08
shape: (3, 3)
┌─────┬─────────┬───────────────┐
│ uf  ┆ itens   ┆ faturamento   │
│ --- ┆ ---     ┆ ---           │
│ str ┆ i64     ┆ decimal[38,2] │
╞═════╪═════════╪═══════════════╡
│ SP  ┆ 4197537 ┆ 506550589.01  │
│ RJ  ┆ 1290222 ┆ 155799791.67  │
│ MG  ┆ 1171705 ┆ 141084338.02  │
└─────┴─────────┴───────────────┘
```

O `python3 - <<'PY'` é o mesmo heredoc da linha de comando: o texto até `PY` vira o script.

### 6.b. Consultando um DataFrame pelo nome

O caminho inverso: um DataFrame que já existe no Python vira uma tabela para o SQL, **só pelo nome da variável**. Aqui, um DataFrame pandas com a meta de vendas de cada estado — o tipo de planilha que chega por e-mail:

```sh
# 6.b.1
python3 - <<'PY'
import duckdb
import pandas as pd

metas = pd.DataFrame({
    "uf":   ["SP", "RJ", "MG", "RS"],
    "meta": [5_000_000, 1_800_000, 1_700_000, 800_000],
})

print(duckdb.sql("""
    SELECT m.uf, m.meta, round(sum(i.price), 2) AS realizado,
           round(100 * sum(i.price) / m.meta, 1) AS pct_meta
    FROM metas m
    JOIN 'dados/olist/olist_customers_dataset.csv'   c ON c.customer_state = m.uf
    JOIN 'dados/olist/olist_orders_dataset.csv'      p USING (customer_id)
    JOIN 'dados/olist/olist_order_items_dataset.csv' i USING (order_id)
    WHERE p.order_status = 'delivered'
    GROUP BY m.uf, m.meta
    ORDER BY m.meta DESC
"""))
PY

```

```
┌─────────┬─────────┬────────────┬──────────┐
│   uf    │  meta   │ realizado  │ pct_meta │
│ varchar │  int64  │   double   │  double  │
├─────────┼─────────┼────────────┼──────────┤
│ SP      │ 5000000 │ 5067633.16 │    101.4 │
│ RJ      │ 1800000 │ 1759651.13 │     97.8 │
│ MG      │ 1700000 │ 1552481.83 │     91.3 │
│ RS      │  800000 │  728897.47 │     91.1 │
└─────────┴─────────┴────────────┴──────────┘
```

`metas` não foi registrado em lugar nenhum: o DuckDB procurou uma variável com esse nome no script e a leu (*replacement scan*). Na mesma consulta, um DataFrame em memória e três CSVs em disco.

### 6.c. Por que o Arrow é mais rápido

Entregar dez milhões de linhas ao pandas e ao **Arrow**, medindo o tempo de cada um:

```sh
# 6.c.1
python3 - <<'PY'
import duckdb, time

def cronometro(rotulo, funcao):
    inicio = time.perf_counter()
    resultado = funcao()
    print(f"{rotulo:8} {time.perf_counter() - inicio:6.2f} s")
    return resultado

consulta = "FROM 'dados/historico/itens_ordenado.parquet'"
df     = cronometro("pandas", lambda: duckdb.sql(consulta).df())
tabela = cronometro("arrow",  lambda: duckdb.sql(consulta).to_arrow_table())
print(df.shape, tabela.shape)

# o caminho de volta: SQL sobre a tabela Arrow, também pelo nome
cronometro("consulta", lambda: duckdb.sql("SELECT uf, sum(preco) FROM tabela GROUP BY ALL").fetchall())
PY

```

```
pandas     4.43 s
arrow      0.50 s
(10000000, 7) (10000000, 7)
consulta   0.11 s
```

![Em cima, DuckDB para pandas: os vetores colunares do DuckDB são convertidos valor a valor para os arrays do pandas, com cópia e conversão de tipos, em 4,4 s. Embaixo, DuckDB para Arrow: o formato em memória do Arrow é colunar como o do DuckDB, e os buffers são entregues quase sem conversão; Polars, PyArrow e o próprio DuckDB leem os mesmos buffers, em 0,5 s](diagramas/06-arrow-zero-copy.svg)

O **Apache Arrow** é um formato padrão de dados colunares **em memória**, como o Parquet é em disco. O DuckDB, o Polars, o PyArrow e o Spark falam Arrow; por isso, entregar um resultado em Arrow é quase só passar ponteiros para os mesmos blocos de memória (*zero-copy*). Para o pandas, cada valor precisa ser convertido para a representação dele. Com dez milhões de linhas, a diferença passa de uma ordem de grandeza.

> **Atenção!** No DuckDB 2.0, `rel.arrow()` devolve um **leitor em fluxo** (`RecordBatchReader`), e não uma tabela: ele mantém a consulta aberta até ser consumido. Para receber a tabela inteira, use `rel.to_arrow_table()`, como acima.

### 6.d. A API relacional

Além do SQL em texto, a relação pode ser montada por métodos, útil quando a consulta é construída pelo programa:

```sh
# 6.d.1
python3 - <<'PY'
import duckdb

historico = duckdb.read_parquet("dados/historico/itens_ordenado.parquet")

resultado = (
    historico
    .filter("uf = 'AC' AND year(data_pedido) = 2025")
    .aggregate("categoria, count(*) AS itens, sum(preco) AS faturamento")
    .order("faturamento DESC")
    .limit(3)
)
print(resultado)
PY

```

```
┌────────────────────┬───────┬───────────────┐
│     categoria      │ itens │  faturamento  │
│      varchar       │ int64 │ decimal(38,2) │
├────────────────────┼───────┼───────────────┤
│ beleza_saude       │    79 │      12475.86 │
│ esporte_lazer      │    79 │       9538.03 │
│ relogios_presentes │    46 │       8357.71 │
└────────────────────┴───────┴───────────────┘
```

Cada método devolve uma nova relação, e nada é executado até o `print`. O DuckDB monta uma consulta só com todas as etapas e a otimiza como se fosse SQL: o filtro, por exemplo, vai para dentro da leitura do Parquet.

### 6.e. Um script de verdade

Um relatório que o time de negócio pede toda segunda-feira: abre o banco em modo somente leitura (para não travar ninguém, seção 5.g), responde a pergunta e grava o resultado em CSV.

```sh
# 6.e.1
cat > relatorio.py <<'PY'
"""Relatório semanal: as cinco categorias que mais faturaram em cada região."""
import duckdb

REGIOES = {
    "Sudeste": ["SP", "RJ", "MG", "ES"],
    "Sul": ["PR", "SC", "RS"],
    "Nordeste": ["BA", "PE", "CE", "MA", "PB", "RN", "AL", "PI", "SE"],
    "Centro-Oeste": ["DF", "GO", "MT", "MS"],
    "Norte": ["AM", "PA", "RO", "TO", "AC", "AP", "RR"],
}

with duckdb.connect("olist.duckdb", read_only=True) as con:
    con.execute("CREATE TEMP TABLE regioes (regiao VARCHAR, uf VARCHAR)")
    con.executemany("INSERT INTO regioes VALUES (?, ?)",
                    [(regiao, uf) for regiao, ufs in REGIOES.items() for uf in ufs])

    relatorio = con.sql("""
        SELECT r.regiao, v.categoria, sum(v.preco) AS faturamento
        FROM vendas v JOIN regioes r USING (uf)
        GROUP BY r.regiao, v.categoria
        QUALIFY row_number() OVER (PARTITION BY r.regiao ORDER BY sum(v.preco) DESC) <= 5
        ORDER BY r.regiao, faturamento DESC
    """)
    relatorio.write_csv("relatorio_regioes.csv")
    print(f"{len(relatorio.fetchall())} linhas gravadas em relatorio_regioes.csv")
PY
python3 relatorio.py
head -6 relatorio_regioes.csv

```

```
25 linhas gravadas em relatorio_regioes.csv
regiao,categoria,faturamento
Centro-Oeste,relogios_presentes,85038.01
Centro-Oeste,beleza_saude,83987.50
Centro-Oeste,esporte_lazer,58467.05
Centro-Oeste,informatica_acessorios,56293.72
Centro-Oeste,cama_mesa_banho,51305.62
```

A tabela temporária `regioes` existe só na memória desta conexão: em modo somente leitura, o arquivo `olist.duckdb` não muda.

### 6.f. O que você deve conseguir explicar

- O que é uma relação no Python, e quando ela é executada.
- Como o DuckDB encontrou o DataFrame `metas` sem que ele fosse registrado.
- Por que entregar o resultado em Arrow é tão mais rápido que em pandas.
- Por que o script do relatório abre o banco com `read_only=True`.

**→ Próxima seção.** Os dados estão no disco desta máquina. Num data lake, eles ficam num object storage, como o S3.

---

## 7. Data lake: S3 e DuckLake

### 7.a. O S3 deste laboratório

O seu container tem um serviço compatível com a API do Amazon S3, o [Versity S3 Gateway](https://github.com/versity/versitygw), na porta 9000. Para o DuckDB e para a AWS CLI, ele **é** um S3: mesmos comandos, mesmas URLs `s3://`. A diferença é que fica dentro do container e guarda cada objeto como um arquivo comum, em `/var/lib/lab/s3/<bucket>/<chave>`, o que vai permitir ver o que acontece por dentro.

A AWS CLI já está apontada para ele pelas variáveis de ambiente:

```sh
# 7.a.1
env | grep ^AWS_ | sort
aws s3 ls

```

```
AWS_ACCESS_KEY_ID=lab
AWS_DEFAULT_REGION=us-east-1
AWS_ENDPOINT_URL=http://localhost:9000
AWS_SECRET_ACCESS_KEY=lab-secret
2026-12-06 11:45:46 lakehouse
```

> No Amazon S3 de verdade, as únicas mudanças seriam as credenciais e a ausência de `AWS_ENDPOINT_URL`. Todo o resto desta seção vale igual.

### 7.b. As credenciais no DuckDB

O DuckDB lê S3 pela extensão `httpfs`, já instalada no ambiente e carregada automaticamente quando uma URL `s3://` aparece. As credenciais são um **secret**. `PERSISTENT` grava o secret em `~/.duckdb/stored_secrets`, para que ele valha em toda sessão futura, da linha de comando e do Python:

```sh
# 7.b.1
duckdb <<'SQL'
CREATE OR REPLACE PERSISTENT SECRET s3_lab (
    TYPE s3,
    KEY_ID 'lab',
    SECRET 'lab-secret',
    REGION 'us-east-1',
    ENDPOINT 'localhost:9000',
    URL_STYLE 'path',
    USE_SSL false
);
SELECT name, type, persistent, scope FROM duckdb_secrets();
SQL

```

```
┌─────────┐
│ Success │
│ boolean │
├─────────┤
│ true    │
└─────────┘
┌─────────┬─────────┬────────────┬───────────────────────────────┐
│  name   │  type   │ persistent │             scope             │
│ varchar │ varchar │  boolean   │           varchar[]           │
├─────────┼─────────┼────────────┼───────────────────────────────┤
│ s3_lab  │ s3      │ true       │ ['s3://', 's3n://', 's3a://'] │
└─────────┴─────────┴────────────┴───────────────────────────────┘
```

`ENDPOINT`, `URL_STYLE` e `USE_SSL` existem só por ser um S3 local, sem HTTPS. Na AWS, bastariam `KEY_ID`, `SECRET` e `REGION` — ou nem isso: `PROVIDER credential_chain` usa as credenciais da máquina, como faz a AWS CLI.

### 7.c. Gravando no bucket

O histórico, particionado por ano, direto no bucket:

```sh
# 7.c.1
duckdb <<'SQL'
.timer on
COPY (SELECT *, year(data_pedido) AS ano FROM 'dados/historico/itens_ordenado.parquet')
TO 's3://lakehouse/historico' (FORMAT parquet, PARTITION_BY (ano));
SQL
aws s3 ls --recursive --human-readable s3://lakehouse/historico/

```

```
Run Time (s): real 2.484 user 3.577685 sys 0.449441
2026-12-06 11:47:09   20.4 MiB historico/ano=2017/data_0.parquet
2026-12-06 11:47:09   20.4 MiB historico/ano=2018/data_0.parquet
2026-12-06 11:47:09   20.4 MiB historico/ano=2019/data_0.parquet
2026-12-06 11:47:08   20.5 MiB historico/ano=2020/data_0.parquet
2026-12-06 11:47:09   20.5 MiB historico/ano=2021/data_0.parquet
2026-12-06 11:47:09   20.5 MiB historico/ano=2022/data_0.parquet
2026-12-06 11:47:08   20.5 MiB historico/ano=2023/data_0.parquet
2026-12-06 11:47:08   20.5 MiB historico/ano=2024/data_0.parquet
2026-12-06 11:47:08   20.4 MiB historico/ano=2025/data_0.parquet
```

Para o S3 não existem pastas: existem **chaves**, e `historico/ano=2017/data_0.parquet` é uma chave só, com barras no nome. As "pastas" que o console da AWS mostra são prefixos. No disco deste S3 local, as mesmas chaves viraram arquivos:

```sh
# 7.c.2
tree /var/lib/lab/s3/lakehouse/historico | head -7

```

```
/var/lib/lab/s3/lakehouse/historico
├── ano=2017
│   └── data_0.parquet
├── ano=2018
│   └── data_0.parquet
├── ano=2019
│   └── data_0.parquet
```

### 7.d. Lendo do bucket: cada requisição conta

No S3, cada leitura é uma requisição HTTP, cobrada e com latência de dezenas de milissegundos. O que o DuckDB fez com o Parquet local — ler só as colunas e os row groups necessários — vale ainda mais aqui, porque ele usa **requisições parciais** (`Range`): pede só os bytes de que precisa de cada arquivo.

```sh
# 7.d.1
duckdb -c "
EXPLAIN ANALYZE
SELECT sum(preco)
FROM read_parquet('s3://lakehouse/historico/**/*.parquet', hive_partitioning = true)
WHERE ano = 2025 AND data_pedido >= '2025-12-01'"

```

```
┌─────────────────────────────────────┐
│┌───────────────────────────────────┐│
││         HTTPFS HTTP Stats         ││
││                                   ││
││            in: 2.0 MiB            ││
││            out: 0 bytes           ││
││              #HEAD: 0             ││
││              #GET: 9              ││
││              #PUT: 0              ││
││              #POST: 0             ││
││             #DELETE: 0            ││
││            #OPTIONS: 0            ││
│└───────────────────────────────────┘│
└─────────────────────────────────────┘
╭─ Summary ───────────╮
│ Total Time: 0.0642s │
│ Data Read:   2.1 MB │
╰─────────────────────╯
╭─ Ungrouped Aggregate ────────────────────────────╮
│ Aggregates: sum(#0)                              │
│ 1 row                                        0µs │
╰─────────────────────────┒┎───────────────────────╯
╭─ Projection ────────────┚┖───────────────────────╮
│ Projections: preco                               │
│ 94,249 rows                                  0µs │
╰─────────────────────────┒┎───────────────────────╯
╭─ Table Scan ────────────┚┖───────────────────────╮
│ Function: READ_PARQUET                           │
│ Projections: preco                               │
│ Filters:                                         │
│ data_pedido >= '2025-12-01 00:00:00'::TIMESTAMP  │
│ File Filters: ano = 2025                         │
│ Scanning Files: 1/9                              │
│ Total Files Read: 1                              │
│ Filename(s):                                     │
│ s3://lakehouse/historico/ano=2025/data_0.parquet │
│ Row Groups Scanned: 3 / 10                       │
│ 94,249 rows                               10.0ms │
╰──────────────────────────────────────────────────╯
```

No topo do plano, `HTTPFS HTTP Stats`: o número de requisições (`#GET`) e os bytes que vieram pela rede (`in`). A partição eliminou oito dos nove arquivos (`Scanning Files: 1/9`), e dentro do arquivo de 2025 as estatísticas de `data_pedido` eliminaram a maior parte dos row groups (`Row Groups Scanned: 3 / 10`). O arquivo tem 20 MB; vieram cerca de 2 MB, em algumas requisições parciais: o rodapé e só os pedaços das colunas e dos row groups necessários.

### 7.e. DuckLake: tabelas no data lake

Arquivos Parquet num bucket não são uma **tabela**. Não há como alterar uma linha sem regravar o arquivo, nem garantir que um leitor não veja um arquivo pela metade, nem saber como os dados estavam ontem. Os **formatos de tabela** — Apache Iceberg, Delta Lake e o **DuckLake** — resolvem isso com uma camada de **metadados** acima dos arquivos: quais arquivos compõem a tabela em cada versão.

O Iceberg e o Delta guardam esses metadados em arquivos JSON e Avro no próprio bucket. O DuckLake, criado pela equipe do DuckDB em 2025, guarda num **banco de dados** — um arquivo DuckDB, um PostgreSQL, um MySQL —, o que torna cada operação uma transação SQL comum. Os dados continuam em Parquet, no bucket.

![DuckLake: o DuckDB conectado a dois lugares; o catálogo, um banco de dados (aqui o arquivo lake.ducklake), guarda os snapshots, as tabelas e a lista de arquivos de cada versão; o bucket S3 guarda os arquivos Parquet de dados e os arquivos de delete. Cada INSERT, UPDATE ou DELETE grava arquivos novos no bucket e registra um snapshot no catálogo](diagramas/07-ducklake.svg)

Crie um lake com o catálogo no arquivo `lake.ducklake` e os dados no bucket, e uma tabela com os pedidos de 2018:

```sh
# 7.e.1
duckdb <<'SQL'
ATTACH 'ducklake:lake.ducklake' AS lake (DATA_PATH 's3://lakehouse/ducklake/');
CREATE TABLE lake.pedidos AS
SELECT order_id AS id_pedido, order_status AS status, order_purchase_timestamp AS data_compra
FROM 'dados/olist/olist_orders_dataset.csv'
WHERE year(order_purchase_timestamp) = 2018;
SELECT status, count(*) AS pedidos FROM lake.pedidos GROUP BY ALL ORDER BY pedidos DESC LIMIT 3;
SQL

```

```
┌───────────┬─────────┐
│  status   │ pedidos │
│  varchar  │  int64  │
├───────────┼─────────┤
│ delivered │   52783 │
│ shipped   │     568 │
│ canceled  │     334 │
└───────────┴─────────┘
```

Agora duas alterações, como as de um sistema real: os pedidos `shipped` (enviados) de antes de julho foram entregues, e os `unavailable` são apagados.

```sh
# 7.e.2
duckdb <<'SQL'
ATTACH 'ducklake:lake.ducklake' AS lake;
UPDATE lake.pedidos SET status = 'delivered'
WHERE status = 'shipped' AND data_compra < '2018-07-01';
DELETE FROM lake.pedidos WHERE status = 'unavailable';
SELECT snapshot_id, changes FROM lake.snapshots();
SQL

```

```
┌─────────────┬───────────────────────────────────────────────────────────┐
│ snapshot_id │                          changes                          │
│    int64    │                  map(varchar, varchar[])                  │
├─────────────┼───────────────────────────────────────────────────────────┤
│           0 │ {schemas_created=[main]}                                  │
│           1 │ {tables_created=[main.pedidos], tables_inserted_into=[1]} │
│           2 │ {tables_inserted_into=[1], tables_deleted_from=[1]}       │
│           3 │ {tables_deleted_from=[1]}                                 │
└─────────────┴───────────────────────────────────────────────────────────┘
```

Cada operação virou um **snapshot**: uma versão da tabela. E as versões antigas continuam consultáveis (*time travel*):

```sh
# 7.e.3
duckdb <<'SQL'
ATTACH 'ducklake:lake.ducklake' AS lake;
SELECT 'versão 1' AS versao, status, count(*) AS pedidos
FROM lake.pedidos AT (VERSION => 1) WHERE status IN ('shipped', 'unavailable') GROUP BY ALL
UNION ALL
SELECT 'atual', status, count(*)
FROM lake.pedidos WHERE status IN ('shipped', 'unavailable') GROUP BY ALL
ORDER BY versao, status;
SQL

```

```
┌──────────┬─────────────┬─────────┐
│  versao  │   status    │ pedidos │
│ varchar  │   varchar   │  int64  │
├──────────┼─────────────┼─────────┤
│ atual    │ shipped     │     108 │
│ versão 1 │ shipped     │     568 │
│ versão 1 │ unavailable │     145 │
└──────────┴─────────────┴─────────┘
```

Como isso é possível, se Parquet não se altera? Veja o bucket:

```sh
# 7.e.4
aws s3 ls --recursive s3://lakehouse/ducklake/

```

```
2026-12-06 11:47:10    2146519 ducklake/main/pedidos/ducklake-01a24bd2-b739-7aa1-94cf-07bb229350ce.parquet
2026-12-06 11:47:10      21445 ducklake/main/pedidos/ducklake-01a24bd2-b8c0-76a1-86e1-be504ed5214a.parquet
2026-12-06 11:47:10       2893 ducklake/main/pedidos/ducklake-01a24bd2-b8c1-7ab9-b242-7ad424069308-delete.parquet
2026-12-06 11:47:10       3872 ducklake/main/pedidos/ducklake-01a24bd2-b8dc-73f6-a724-030ca54cae6f-delete.parquet
```

Nenhum arquivo foi alterado; arquivos **novos** foram acrescentados. O `UPDATE` gravou as linhas novas num Parquet novo e marcou as antigas como apagadas num **arquivo de delete** (`-delete.parquet`); o `DELETE` gravou outro arquivo de delete. Cada snapshot no catálogo diz quais arquivos valem naquela versão. O catálogo é um banco DuckDB comum, que você pode abrir:

```sh
# 7.e.5
duckdb -readonly lake.ducklake -c "
SELECT table_name FROM duckdb_tables() WHERE table_name LIKE 'ducklake_%' ORDER BY ALL LIMIT 8"

```

```
┌───────────────────────────────┐
│          table_name           │
│            varchar            │
├───────────────────────────────┤
│ ducklake_column               │
│ ducklake_column_mapping       │
│ ducklake_column_tag           │
│ ducklake_data_file            │
│ ducklake_delete_file          │
│ ducklake_file_column_stats    │
│ ducklake_file_partition_value │
│ ducklake_file_variant_stats   │
└───────────────────────────────┘
```

### 7.f. O que você deve conseguir explicar

- Por que, para o S3, `historico/ano=2017/data_0.parquet` é uma chave e não um arquivo dentro de pastas.
- O que são as requisições parciais (`Range`), e por que pushdown importa ainda mais num object storage.
- O que falta a um conjunto de arquivos Parquet para ser uma tabela, e o que um formato de tabela acrescenta.
- Onde o DuckLake guarda os metadados, e onde o Iceberg guarda.
- Como o `UPDATE` funcionou sem alterar nenhum arquivo Parquet.

**→ Próxima seção.** Você tem todas as peças. Falta encadeá-las.

---

## 8. Um pipeline em camadas

### 8.a. Bronze, prata e ouro

A organização mais comum de um data lake é a **arquitetura medalhão**, em três camadas:

| Camada | O que guarda | Neste laboratório |
|---|---|---|
| **Bronze** | o dado bruto, como chegou da origem | os CSVs da Olist, sem nenhuma alteração |
| **Prata** | o dado limpo: tipado, padronizado, sem duplicatas, com as junções óbvias feitas | Parquet: pedidos com cliente e avaliação, itens com categoria |
| **Ouro** | o dado pronto para uma pergunta de negócio | Parquet: vendas mensais por estado e categoria; entrega × avaliação |

![O pipeline: os CSVs da Olist chegam à camada bronze do bucket sem alteração (aws s3 cp); o DuckDB lê a bronze, limpa e junta, e grava a prata em Parquet; o DuckDB lê a prata, agrega e grava a ouro; um painel, um script Python ou o próprio DuckDB consultam a ouro](diagramas/08-pipeline-medalhao.svg)

A bronze preserva a origem: se um erro for descoberto na prata, ela é refeita a partir da bronze, sem voltar ao sistema de origem.

### 8.b. Bronze: o dado como chegou

```sh
# 8.b.1
aws s3 cp --recursive --quiet dados/olist/ s3://lakehouse/bronze/olist/ --exclude "*geolocation*"
aws s3 ls s3://lakehouse/bronze/olist/

```

```
2026-12-06 11:47:12    9033957 olist_customers_dataset.csv
2026-12-06 11:47:12   15438671 olist_order_items_dataset.csv
2026-12-06 11:47:12    5777138 olist_order_payments_dataset.csv
2026-12-06 11:47:12   14451670 olist_order_reviews_dataset.csv
2026-12-06 11:47:12   17654914 olist_orders_dataset.csv
2026-12-06 11:47:12    2379446 olist_products_dataset.csv
2026-12-06 11:47:12     174703 olist_sellers_dataset.csv
2026-12-06 11:47:12       2613 product_category_name_translation.csv
```

### 8.c. Prata e ouro, num arquivo SQL

O pipeline é um arquivo `.sql`. Ele pode ser versionado no Git, revisado e executado por um agendador, como qualquer código.

```sh
# 8.c.1
cat > pipeline.sql <<'SQL'
-- Pipeline Olist: bronze (CSV) -> prata (Parquet) -> ouro (Parquet), no bucket lakehouse.
-- Idempotente: pode rodar de novo, e regrava as camadas prata e ouro.
.timer on
SET VARIABLE bronze = 's3://lakehouse/bronze/olist';

-- PRATA ---------------------------------------------------------------------
-- pedidos: um por linha, com o estado do cliente e a nota média da avaliação
COPY (
    WITH notas AS (
        SELECT order_id, avg(review_score) AS nota
        FROM read_csv(getvariable('bronze') || '/olist_order_reviews_dataset.csv')
        GROUP BY ALL
    )
    SELECT p.order_id                      AS id_pedido,
           p.order_status                  AS status,
           p.order_purchase_timestamp      AS data_compra,
           p.order_delivered_customer_date AS data_entrega,
           p.order_estimated_delivery_date AS data_prevista,
           date_diff('day', p.order_estimated_delivery_date, p.order_delivered_customer_date) AS dias_atraso,
           c.customer_unique_id            AS id_cliente,
           c.customer_state                AS uf,
           n.nota
    FROM read_csv(getvariable('bronze') || '/olist_orders_dataset.csv') p
    JOIN read_csv(getvariable('bronze') || '/olist_customers_dataset.csv') c USING (customer_id)
    LEFT JOIN notas n USING (order_id)
) TO 's3://lakehouse/prata/pedidos.parquet';

-- itens: um por linha, com a categoria em português e em inglês
COPY (
    SELECT i.order_id      AS id_pedido,
           i.order_item_id AS item,
           i.product_id    AS id_produto,
           i.seller_id     AS id_vendedor,
           coalesce(pr.product_category_name, 'sem_categoria') AS categoria,
           coalesce(t.product_category_name_english, 'no_category') AS categoria_en,
           i.price::DECIMAL(10,2)         AS preco,
           i.freight_value::DECIMAL(10,2) AS frete
    FROM read_csv(getvariable('bronze') || '/olist_order_items_dataset.csv') i
    LEFT JOIN read_csv(getvariable('bronze') || '/olist_products_dataset.csv') pr USING (product_id)
    LEFT JOIN read_csv(getvariable('bronze') || '/product_category_name_translation.csv') t
           USING (product_category_name)
) TO 's3://lakehouse/prata/itens.parquet';

-- OURO ----------------------------------------------------------------------
-- vendas mensais por estado e categoria (só pedidos entregues)
COPY (
    SELECT date_trunc('month', p.data_compra)::DATE AS mes, p.uf, i.categoria,
           count(DISTINCT p.id_pedido) AS pedidos,
           sum(i.preco)                AS faturamento,
           sum(i.frete)                AS frete
    FROM 's3://lakehouse/prata/pedidos.parquet' p
    JOIN 's3://lakehouse/prata/itens.parquet' i USING (id_pedido)
    WHERE p.status = 'delivered'
    GROUP BY ALL
    ORDER BY mes, uf, categoria
) TO 's3://lakehouse/ouro/vendas_mensais.parquet';

-- entrega x avaliação, por estado
COPY (
    SELECT uf,
           count(*)                                       AS pedidos,
           round(avg(CASE WHEN dias_atraso > 0 THEN 1.0 ELSE 0 END) * 100, 1) AS pct_atrasados,
           round(avg(nota) FILTER (WHERE dias_atraso <= 0), 2) AS nota_no_prazo,
           round(avg(nota) FILTER (WHERE dias_atraso > 0), 2)  AS nota_atrasado
    FROM 's3://lakehouse/prata/pedidos.parquet'
    WHERE status = 'delivered' AND data_entrega IS NOT NULL
    GROUP BY ALL
    ORDER BY pedidos DESC
) TO 's3://lakehouse/ouro/entrega_avaliacao.parquet';
SQL
echo "pipeline.sql: $(wc -l < pipeline.sql) linhas"

```

```
pipeline.sql: 69 linhas
```

Duas novidades no SQL: `SET VARIABLE` e `getvariable()` guardam o caminho da bronze num lugar só; e `FILTER (WHERE ...)` restringe as linhas de **uma** agregação, sem afetar as outras do mesmo `SELECT`.

### 8.d. Executando o pipeline

`duckdb -f` executa um arquivo SQL. O banco é em memória: o pipeline não guarda estado nenhum fora do bucket.

```sh
# 8.d.1
duckdb -f pipeline.sql
aws s3 ls --recursive --human-readable s3://lakehouse/prata/
aws s3 ls --recursive --human-readable s3://lakehouse/ouro/

```

```
Run Time (s): real 0.000 user 0.000235 sys 0.000036
Run Time (s): real 0.380 user 0.391218 sys 0.055848
Run Time (s): real 0.227 user 0.198762 sys 0.017350
Run Time (s): real 0.066 user 0.058259 sys 0.009169
Run Time (s): real 0.013 user 0.006854 sys 0.002249
2026-12-06 11:47:14    6.6 MiB prata/itens.parquet
2026-12-06 11:47:13    7.9 MiB prata/pedidos.parquet
2026-12-06 11:47:14    1.4 KiB ouro/entrega_avaliacao.parquet
2026-12-06 11:47:14  136.2 KiB ouro/vendas_mensais.parquet
```

### 8.e. Consumindo a camada ouro

Quem consome a camada ouro não precisa saber de onde ela veio nem como foi calculada. Os cinco estados com mais pedidos, e o que o atraso faz com a nota em cada um:

```sh
# 8.e.1
duckdb -c "FROM 's3://lakehouse/ouro/entrega_avaliacao.parquet' LIMIT 5"

```

```
┌─────────┬─────────┬───────────────┬───────────────┬───────────────┐
│   uf    │ pedidos │ pct_atrasados │ nota_no_prazo │ nota_atrasado │
│ varchar │  int64  │    double     │    double     │    double     │
├─────────┼─────────┼───────────────┼───────────────┼───────────────┤
│ SP      │   40494 │           4.5 │          4.33 │          2.55 │
│ RJ      │   12350 │          12.1 │          4.24 │          1.91 │
│ MG      │   11354 │           4.6 │          4.28 │          2.36 │
│ RS      │    5344 │           6.1 │          4.31 │          2.21 │
│ PR      │    4923 │           4.0 │           4.3 │          2.68 │
└─────────┴─────────┴───────────────┴───────────────┴───────────────┘
```

O padrão da seção 4.f se repete em todos os estados: o atraso custa de um ponto e meio a mais de dois pontos de nota. No Rio de Janeiro, onde um em cada oito pedidos atrasa, a nota dos atrasados fica abaixo de 2. E a ouro de vendas responde, em milissegundos, perguntas que antes pediam quatro junções:

```sh
# 8.e.2
duckdb -c "
SELECT categoria, sum(faturamento) AS faturamento_2018
FROM 's3://lakehouse/ouro/vendas_mensais.parquet'
WHERE year(mes) = 2018
GROUP BY ALL ORDER BY faturamento_2018 DESC LIMIT 5"

```

```
┌────────────────────────┬──────────────────┐
│       categoria        │ faturamento_2018 │
│        varchar         │  decimal(38,2)   │
├────────────────────────┼──────────────────┤
│ beleza_saude           │        755724.50 │
│ relogios_presentes     │        687855.20 │
│ cama_mesa_banho        │        532358.85 │
│ esporte_lazer          │        517166.26 │
│ informatica_acessorios │        496269.30 │
└────────────────────────┴──────────────────┘
```

### 8.f. O que você deve conseguir explicar

- O papel de cada camada da arquitetura medalhão, e por que a bronze não é alterada.
- Por que o pipeline pode rodar várias vezes sem duplicar dados.
- Por que o pipeline não precisa de um arquivo `.duckdb`.
- Que partes deste pipeline mudariam para rodá-lo na AWS, com o S3 de verdade e um agendador.

---

## 9. Desafio

O time comercial da Olist quer uma nova tabela na camada ouro: **o desempenho de cada vendedor**. Para cada vendedor com pelo menos 30 pedidos entregues, a tabela deve ter:

| Coluna | O que é |
|---|---|
| `id_vendedor` | o identificador do vendedor |
| `uf_vendedor` | o estado do vendedor (está em `olist_sellers_dataset.csv`, que ainda não chegou à prata) |
| `pedidos` | pedidos entregues que tiveram ao menos um item desse vendedor |
| `faturamento` | soma do preço dos itens do vendedor nesses pedidos |
| `pct_atrasados` | percentual desses pedidos entregues depois da data prevista |
| `nota_media` | nota média das avaliações desses pedidos |

### 9.a. O que entregar

1. **Um passo novo no pipeline**, que leve os vendedores da bronze para a prata (`s3://lakehouse/prata/vendedores.parquet`) e gere a ouro `s3://lakehouse/ouro/vendedores.parquet`. O pipeline precisa continuar idempotente.
2. **A execução**, com `duckdb -f pipeline.sql`.
3. **Três consultas** sobre a ouro nova:
   - os cinco vendedores de maior faturamento, com o percentual de atraso e a nota de cada um;
   - os cinco vendedores com **pior** nota média, e o percentual de atraso deles;
   - a nota média dos vendedores com `pct_atrasados` acima de 15%, comparada com a dos demais.
4. **Uma frase** que responda: o que você diria ao time comercial sobre a relação entre atraso e nota, olhando por vendedor?

### 9.b. Para conferir

- Quantas linhas tem a sua ouro de vendedores? Compare com `SELECT count(DISTINCT seller_id) FROM 's3://lakehouse/bronze/olist/olist_sellers_dataset.csv'`, e explique a diferença.
- Um pedido com itens de dois vendedores conta para os dois? Deveria?
- O `pct_atrasados` de cada vendedor está entre 0 e 100? E a `nota_media` entre 1 e 5?

<details>
<summary><b>Solução de referência</b> (tente antes de abrir)</summary>

Esta é **uma** solução possível. Acrescente ao fim do `pipeline.sql`:

```sh
cat >> pipeline.sql <<'SQL'

-- PRATA: vendedores --------------------------------------------------------
COPY (
    SELECT seller_id AS id_vendedor, seller_city AS cidade, seller_state AS uf
    FROM read_csv(getvariable('bronze') || '/olist_sellers_dataset.csv')
) TO 's3://lakehouse/prata/vendedores.parquet';

-- OURO: desempenho por vendedor ---------------------------------------------
COPY (
    WITH pedidos_vendedor AS (
        -- um pedido por vendedor, mesmo que ele tenha vendido vários itens no pedido
        SELECT i.id_vendedor, p.id_pedido, p.dias_atraso, p.nota, sum(i.preco) AS valor
        FROM 's3://lakehouse/prata/itens.parquet' i
        JOIN 's3://lakehouse/prata/pedidos.parquet' p USING (id_pedido)
        WHERE p.status = 'delivered' AND p.data_entrega IS NOT NULL
        GROUP BY ALL
    )
    SELECT pv.id_vendedor,
           v.uf AS uf_vendedor,
           count(*) AS pedidos,
           sum(pv.valor) AS faturamento,
           round(avg(CASE WHEN pv.dias_atraso > 0 THEN 1.0 ELSE 0 END) * 100, 1) AS pct_atrasados,
           round(avg(pv.nota), 2) AS nota_media
    FROM pedidos_vendedor pv
    JOIN 's3://lakehouse/prata/vendedores.parquet' v USING (id_vendedor)
    GROUP BY ALL
    HAVING count(*) >= 30
    ORDER BY faturamento DESC
) TO 's3://lakehouse/ouro/vendedores.parquet';
SQL
duckdb -f pipeline.sql > /dev/null && echo "pipeline ok"

```

As três consultas:

```sh
duckdb <<'SQL'
SELECT * EXCLUDE (uf_vendedor) FROM 's3://lakehouse/ouro/vendedores.parquet'
ORDER BY faturamento DESC LIMIT 5;

SELECT id_vendedor, pedidos, pct_atrasados, nota_media
FROM 's3://lakehouse/ouro/vendedores.parquet'
ORDER BY nota_media LIMIT 5;

SELECT pct_atrasados > 15 AS muito_atraso, count(*) AS vendedores,
       round(avg(nota_media), 2) AS nota_media
FROM 's3://lakehouse/ouro/vendedores.parquet'
GROUP BY ALL ORDER BY ALL;
SQL

```

```
┌──────────────────────────────────┬─────────┬───────────────┬───────────────┬────────────┐
│           id_vendedor            │ pedidos │  faturamento  │ pct_atrasados │ nota_media │
│             varchar              │  int64  │ decimal(38,2) │    double     │   double   │
├──────────────────────────────────┼─────────┼───────────────┼───────────────┼────────────┤
│ 4869f7a5dfa277a7dca6462dcf3b52b2 │    1124 │     226987.93 │          10.5 │       4.15 │
│ 53243585a1d6dc2643021fd1853d8905 │     348 │     217940.44 │           3.4 │       4.19 │
│ 4a3ca9315b744ce9f8e9374361493884 │    1772 │     196882.12 │           9.7 │       3.85 │
│ fa1c13f2614d7b5c4749cbc52fecda94 │     578 │     190917.14 │           9.2 │       4.37 │
│ 7c67e1448b00f6e969d365cea6b010ab │     973 │     186570.05 │           9.1 │        3.5 │
└──────────────────────────────────┴─────────┴───────────────┴───────────────┴────────────┘
┌──────────────────────────────────┬─────────┬───────────────┬────────────┐
│           id_vendedor            │ pedidos │ pct_atrasados │ nota_media │
│             varchar              │  int64  │    double     │   double   │
├──────────────────────────────────┼─────────┼───────────────┼────────────┤
│ 1ca7077d890b907f89be8c954a02686a │     108 │          16.7 │       2.39 │
│ 2eb70248d66e0e3ef83659f71b244378 │     187 │          11.2 │       2.79 │
│ a49928bcdf77c55c6d6e05e09a9b4ca5 │      96 │          21.9 │       3.03 │
│ 972d0f9cf61b499a4812cf0bfa3ad3c4 │      81 │          11.1 │       3.03 │
│ 54965bbe3e4f07ae045b90b0b8541f52 │      73 │          30.1 │       3.14 │
└──────────────────────────────────┴─────────┴───────────────┴────────────┘
┌──────────────┬────────────┬────────────┐
│ muito_atraso │ vendedores │ nota_media │
│   boolean    │   int64    │   double   │
├──────────────┼────────────┼────────────┤
│ false        │        590 │       4.19 │
│ true         │         37 │       3.68 │
└──────────────┴────────────┴────────────┘
```

**Sobre as perguntas de conferência.** A ouro tem bem menos linhas que o total de vendedores porque o `HAVING count(*) >= 30` descarta os pequenos — a maioria dos vendedores da Olist tem poucos pedidos. Um pedido com itens de dois vendedores conta para os dois, e deve: o cliente avaliou a entrega inteira, e os dois participaram dela. É por isso que `pedidos_vendedor` agrupa por vendedor e pedido antes de agregar: sem isso, um vendedor com três itens num pedido teria esse pedido contado três vezes, e a nota e o atraso pesariam triplicados.

**A frase.** Os vendedores com muito atraso têm nota média visivelmente menor, e os de pior nota quase sempre têm atraso alto: a nota do cliente mede, em boa parte, a logística. Para o time comercial, o atraso é um indicador antecipado de reclamação — vale acompanhá-lo por vendedor antes que a nota caia.

</details>

---

## Referências

Cada referência indica as seções deste roteiro a que ela se liga.

### Artigos de base

| Referência | O que traz | Seções |
|---|---|---|
| M. Raasveldt, H. Mühleisen. [*DuckDB: an Embeddable Analytical Database*](https://doi.org/10.1145/3299869.3320212). SIGMOD, 2019. | O artigo que apresenta o DuckDB e o argumento do banco analítico embutido. | 1 |
| P. Boncz, M. Zukowski, N. Nes. [*MonetDB/X100: Hyper-Pipelining Query Execution*](https://www.cidrdb.org/cidr2005/papers/P19.pdf). CIDR, 2005. | A origem da execução vetorizada. | 5 |
| V. Leis et al. [*Morsel-Driven Parallelism*](https://doi.org/10.1145/2588555.2610507). SIGMOD, 2014. | O modelo de paralelismo que o DuckDB usa. | 5 |
| A. Kuschewski et al. [*BtrBlocks: Efficient Columnar Compression for Data Lakes*](https://doi.org/10.1145/3589263). SIGMOD, 2023. | Compressão colunar por segmento, com escolha automática do algoritmo. | 5 |
| A. Afroozeh, L. Kuffó, P. Boncz. [*ALP: Adaptive Lossless floating-Point Compression*](https://doi.org/10.1145/3626717). SIGMOD, 2024. | O ALP, que comprime números de ponto flutuante (`DOUBLE`). | 5 |
| P. Boncz, T. Neumann, V. Leis. [*FSST: Fast Random Access String Compression*](https://doi.org/10.14778/3407790.3407851). VLDB, 2020. | O FSST, que comprime as colunas de texto. | 5 |
| M. Armbrust et al. [*Lakehouse: A New Generation of Open Platforms*](https://www.cidrdb.org/cidr2021/papers/cidr2021_paper17.pdf). CIDR, 2021. | O argumento do lakehouse: tabelas transacionais sobre arquivos abertos. | 7, 8 |

### Documentação

| Referência | Seções |
|---|---|
| [Leitura de CSV](https://duckdb.org/docs/stable/data/csv/overview) e o [sniffer](https://duckdb.org/docs/stable/data/csv/auto_detection) | 2 |
| [Parquet no DuckDB](https://duckdb.org/docs/stable/data/parquet/overview) e a [especificação do formato](https://parquet.apache.org/docs/file-format/) | 3 |
| [Particionamento Hive](https://duckdb.org/docs/stable/data/partitioning/hive_partitioning) | 3, 7 |
| [SQL amigável do DuckDB](https://duckdb.org/docs/stable/sql/dialect/friendly_sql) | 4 |
| [Funções de janela](https://duckdb.org/docs/stable/sql/functions/window_functions) e [`PIVOT`](https://duckdb.org/docs/stable/sql/statements/pivot) | 4 |
| [Ajuste de desempenho](https://duckdb.org/docs/stable/guides/performance/overview) e [uso de memória](https://duckdb.org/docs/stable/guides/performance/how_to_tune_workloads) | 5 |
| [Concorrência](https://duckdb.org/docs/stable/connect/concurrency) | 5 |
| [API Python](https://duckdb.org/docs/stable/clients/python/overview) | 6 |
| [Extensão `httpfs` e S3](https://duckdb.org/docs/stable/core_extensions/httpfs/s3api) e [secrets](https://duckdb.org/docs/stable/configuration/secrets_manager) | 7 |
| [DuckLake](https://ducklake.select/) e o [manifesto](https://ducklake.select/manifesto/) | 7 |
| [Versity S3 Gateway](https://github.com/versity/versitygw) | 7 |
| [Base pública da Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce), também em [labzinho/dataset-olist](https://github.com/labzinho/dataset-olist) | 1 |

### Para ir além

| Referência | Seções |
|---|---|
| J. Tigani. [*Big Data is Dead*](https://motherduck.com/blog/big-data-is-dead/). MotherDuck, 2023. O argumento de que a maioria das bases analíticas cabe numa máquina. | 1 |
| M. Kleppmann. [*Designing Data-Intensive Applications*](https://dataintensive.net/). O'Reilly. Capítulo 3: armazenamento por linha e por coluna. | 5 |
| [Apache Arrow](https://arrow.apache.org/overview/): o formato colunar em memória. | 6 |
| [dbt-duckdb](https://github.com/duckdb/dbt-duckdb): o DuckDB como motor do dbt. | 1, 8 |

---

## A. Encerrando o ambiente

Ao fim de cada aula, pare a instância: no Console AWS (`us-east-1`), **EC2** > **Instances**, selecione a sua instância **`lab-duckdb-embedded-<data e hora>`** e clique em **Instance state** > **Stop instance**. Os dados são preservados, e na próxima aula basta seguir [Retomando o laboratório](#retomando-o-laboratório).

Quando o laboratório tiver terminado de vez, use **Instance state** > **Terminate instance**. Isso apaga a instância e o disco; não há o que preservar.

## B. Troubleshooting

Antes de qualquer coisa, rode a verificação — ela costuma responder sozinha:

<!-- executor: pular -->
```sh
curl -sS https://raw.githubusercontent.com/labzinho/duckdb-embedded-demo/main/scripts/check.sh | bash

```

### A página `http://<IP-PUBLICO>:8080` não abre

Logo após o `launch-lab.sh`, a instância ainda está instalando o Docker e baixando a imagem: aguarde de 3 a 5 minutos e atualize o navegador. Depois de religar a instância, confira se está usando o **novo** IP público — ele muda a cada reinício.

### `No files found that match the pattern "dados/olist/..."`

Ou o terminal não está na pasta do projeto, ou a preparação do primeiro boot não terminou. Volte para a pasta e confira:

<!-- executor: pular -->
```sh
cd ~/project
cat /var/log/lab/carga.log

```

Se a última linha não for `Dados prontos.`, rode a preparação de novo. Ela só repõe o que estiver faltando:

<!-- executor: pular -->
```sh
preparar-dados

```

### `No files found ... dados/historico/...`

Os arquivos do histórico sintético são criados por você, nas seções 3.a, 3.b e 3.e. Rode esses blocos de novo, na ordem.

### `Catalog Error: Table with name vendas does not exist!` (ou `historico`)

As tabelas do `olist.duckdb` são criadas em 2.e (`pedidos`, `itens`...), 4.a (`vendas`) e 5.b (`historico`). Confira em que banco você está: sem o nome do arquivo, `duckdb` abre um banco vazio, em memória.

### `Could not set lock on file "olist.duckdb"`

Outro processo está com o banco aberto para escrita (seção 5.g). Pode ser um `duckdb` interativo em outro terminal, ou um script Python que ainda não terminou. Feche-o; se não souber qual é, o erro mostra o `PID`, e `ps -p <PID> -o pid,cmd` mostra o comando.

### `HTTP 403` ou `InvalidAccessKeyId` ao acessar `s3://`

O secret do S3 não foi criado, ou foi criado com outros valores. Repita o bloco 7.b.1. Para ver o que está registrado: `duckdb -c "FROM duckdb_secrets()"`.

### `Could not establish connection` ao acessar `s3://` ou na AWS CLI

O S3 local não está respondendo. Veja o fim do log:

<!-- executor: pular -->
```sh
tail -5 /var/log/lab/s3.log

```

O serviço volta sozinho em alguns segundos se cair. Se o problema persistir, reinicie o container a partir da instância: `docker restart duckdb-lab` (pelo SSH ou pelo **EC2 Instance Connect**).

### `Out of Memory Error`

Fora da seção 5.f, onde ele é provocado de propósito, este erro indica que uma sessão ficou com o `memory_limit` baixo. O `SET` vale só para a sessão em que foi executado: abra uma nova (`duckdb` de novo) e o limite volta ao padrão.

### Os resultados não batem com o texto

Contagens e somas devem bater exatamente; tempos e nomes de arquivos, não (veja [Convenções](#convenções)). Se uma contagem diferir, o caso mais comum é um bloco anterior que não foi executado, ou foi executado duas vezes com resultado diferente — por exemplo, o `UPDATE` de 7.e.2 executado antes do `CREATE` de 7.e.1. Para recomeçar o DuckLake do zero:

<!-- executor: pular -->
```sh
rm -f lake.ducklake*
aws s3 rm --recursive --quiet s3://lakehouse/ducklake/

```

### Recomeçar do zero

Apaga tudo o que você criou (banco, Parquets, conteúdo do bucket e o secret) e repõe os dados originais:

<!-- executor: pular -->
```sh
cd ~/project
rm -rf olist.duckdb* lake.ducklake* dados/historico relatorio.py relatorio_regioes.csv pipeline.sql
rm -rf ~/.duckdb/stored_secrets
aws s3 rm --recursive --quiet s3://lakehouse/
preparar-dados

```

## C. Execução local

Fora do horário de aula, é possível executar o mesmo ambiente em qualquer máquina com Docker. A imagem é publicada para `linux/amd64` e `linux/arm64` (inclusive Macs com Apple Silicon), e precisa de cerca de **4 GB de RAM** livres e **5 GB de disco** para os arquivos que você vai gerar.

Baixe o `compose.yaml` numa pasta vazia e inicialize o container:

<!-- executor: pular -->
```sh
mkdir duckdb-lab && cd duckdb-lab
curl -sSO https://raw.githubusercontent.com/labzinho/duckdb-embedded-demo/main/compose.yaml
docker compose up -d

```

Ou, sem baixar nada:

<!-- executor: pular -->
```sh
docker run -d --name duckdb-lab -p 8080:8080 ghcr.io/labzinho/duckdb-lab-docker-image:latest

```

Acesse `http://localhost:8080` no navegador e siga o tutorial a partir do [Passo 3](#passo-3-acessar-a-ide).

> Os tempos dependem da sua máquina. Com mais núcleos, as consultas ficam mais rápidas e a diferença entre uma e duas threads (seção 5.d) muda: o DuckDB usa todos os núcleos que encontrar.

Para parar e retomar depois, preservando os dados:

<!-- executor: pular -->
```sh
docker stop duckdb-lab
docker start duckdb-lab

```

Para encerrar e remover o container (os dados serão descartados):

<!-- executor: pular -->
```sh
docker compose down

```
