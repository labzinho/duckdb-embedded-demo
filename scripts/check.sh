#!/usr/bin/env bash
#
# Verifica se o ambiente do laboratório está íntegro. Roda no terminal do
# code-server:
#
#   curl -sS https://raw.githubusercontent.com/labzinho/duckdb-embedded-demo/main/scripts/check.sh | bash
#
# Use este script sempre que uma seção do laboratório não se comportar como o
# texto descreve: ele diz o que está faltando em vez de deixar você adivinhar.
#
set -uo pipefail

FALHAS=0
PROJETO=/home/barbosa/project

ok()    { printf '  \033[32m✓\033[0m %s\n' "$1"; }
falha() { printf '  \033[31m✗\033[0m %s\n' "$1"; FALHAS=$((FALHAS + 1)); }
aviso() { printf '  \033[33m!\033[0m %s\n' "$1"; }
titulo(){ printf '\n\033[1m%s\033[0m\n' "$1"; }

# Valor de uma consulta de uma linha e uma coluna, sem formatação.
valor() { duckdb -noheader -list "$@" 2>/dev/null | head -1; }

titulo "Ferramentas"
if ! command -v duckdb >/dev/null 2>&1; then
    falha "duckdb não encontrado no PATH"
    echo; echo "Este script roda no terminal do code-server, não no CloudShell nem no seu computador."
    exit 1
fi
VERSAO_CLI=$(duckdb --version | awk '{print $1}')
ok "duckdb (linha de comando) $VERSAO_CLI"

VERSAO_PY=$(python3 -c 'import duckdb; print("v" + duckdb.__version__)' 2>/dev/null)
if [ -z "$VERSAO_PY" ]; then
    falha "pacote Python duckdb ausente — necessário na seção 6"
elif [ "$VERSAO_PY" = "$VERSAO_CLI" ]; then
    ok "duckdb (Python) $VERSAO_PY"
else
    aviso "duckdb (Python) $VERSAO_PY, diferente da linha de comando ($VERSAO_CLI)"
fi
for pacote in pandas polars pyarrow; do
    v=$(python3 -c "import $pacote; print($pacote.__version__)" 2>/dev/null)
    [ -n "$v" ] && ok "$pacote $v" || falha "pacote Python $pacote ausente — necessário na seção 6"
done
command -v aws >/dev/null 2>&1 && ok "$(aws --version | awk '{print $1}')" || falha "AWS CLI ausente — necessária nas seções 7 e 8"

titulo "Extensões do DuckDB"
for ext in httpfs ducklake; do
    inst=$(valor -c "SELECT installed FROM duckdb_extensions() WHERE extension_name = '$ext'")
    [ "$inst" = "true" ] && ok "$ext instalada" || falha "$ext não instalada (rode: duckdb -c \"INSTALL $ext\")"
done

titulo "Dados do curso"
if grep -q 'FALHOU' /var/log/lab/carga.log 2>/dev/null; then
    falha "a preparação dos dados falhou (veja /var/log/lab/carga.log)"
elif grep -q '^Dados prontos' /var/log/lab/carga.log 2>/dev/null || [ -f /var/lib/lab/.dados-preparados ]; then
    ok "preparação do primeiro boot concluída"
else
    aviso "preparação em andamento — acompanhe com: cat /var/log/lab/carga.log"
fi
CSVS=$(ls "$PROJETO"/dados/olist/*.csv 2>/dev/null | wc -l)
if [ "$CSVS" -eq 9 ]; then
    ok "dados/olist: 9 CSVs da Olist"
else
    falha "dados/olist: $CSVS CSVs, esperados 9 (rode: preparar-dados)"
fi
PEDIDOS=$(valor -c "SELECT count(*) FROM '$PROJETO/dados/olist/olist_orders_dataset.csv'")
[ "$PEDIDOS" = "99441" ] && ok "olist_orders_dataset.csv: 99441 pedidos" \
    || falha "olist_orders_dataset.csv: ${PEDIDOS:-ilegível}, esperados 99441"

titulo "S3 local"
if aws s3 ls >/dev/null 2>&1; then
    ok "respondendo em $AWS_ENDPOINT_URL"
    if aws s3 ls s3://lakehouse >/dev/null 2>&1; then
        ok "bucket lakehouse"
    else
        falha "bucket lakehouse ausente (rode: preparar-dados)"
    fi
else
    falha "o S3 local não respondeu (veja: tail /var/log/lab/s3.log)"
fi

# O que o aluno cria ao longo do roteiro: ausência é aviso, não falha.
titulo "O que você já criou"
if [ -f "$PROJETO/olist.duckdb" ]; then
    TABELAS=$(valor -readonly "$PROJETO/olist.duckdb" -c "SELECT count(*) FROM duckdb_tables()")
    if [ -n "$TABELAS" ]; then
        ok "olist.duckdb: $TABELAS tabelas"
    else
        aviso "olist.duckdb existe, mas está em uso por outro processo (seção 5.g)"
    fi
else
    aviso "olist.duckdb: ainda não criado — você o cria na seção 2.e"
fi
for arquivo in itens.csv itens.parquet itens_ordenado.parquet; do
    if [ -f "$PROJETO/dados/historico/$arquivo" ]; then
        ok "dados/historico/$arquivo ($(du -h "$PROJETO/dados/historico/$arquivo" | cut -f1))"
    else
        aviso "dados/historico/$arquivo: ainda não criado — seção 3"
    fi
done
SECRET=$(valor -c "SELECT name FROM duckdb_secrets() WHERE name = 's3_lab'")
[ "$SECRET" = "s3_lab" ] && ok "secret s3_lab" || aviso "secret s3_lab: ainda não criado — seção 7.b"

titulo "Resultado"
if [ "$FALHAS" -eq 0 ]; then
    printf '  \033[32mAmbiente pronto.\033[0m\n\n'
    exit 0
fi
printf '  \033[31m%d verificação(ões) falharam.\033[0m\n' "$FALHAS"
cat <<'FIM'

  Se a preparação ainda estiver em andamento, espere e rode de novo. Para
  repor os dados do curso (nada do que você criou é apagado):

    preparar-dados

FIM
exit 1
