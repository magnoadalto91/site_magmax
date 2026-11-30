"""
Versiona os arquivos do site pelo conteúdo, para o navegador e o Cloudflare
nunca servirem uma versão antiga.

O que faz, em todas as páginas .html da raiz:
  1. Troca cada referência local (css/, js/, assets/) por "arquivo?v=<hash>",
     onde o hash vem do conteúdo do próprio arquivo. Mudou o arquivo, muda a URL;
     não mudou, a URL continua igual e o cache continua valendo.
  2. Grava <meta name="build-version" content="..."> com a versão do site inteiro.
  3. Gera version.json com essa mesma versão. O js/experience.js compara as duas
     e recarrega a página quando o HTML em cache ficou para trás.

Uso (antes de cada commit; o tools/pre-commit faz isso sozinho se instalado):
    python tools/versionar.py
"""
import hashlib
import json
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = re.compile(r'''((?:src|href)=")((?:css|js|assets)/[^"?#]+)(?:\?v=[^"#]*)?(")''')
META = re.compile(r'<meta name="build-version" content="[^"]*" />\n?')
BINARIOS = ('.webp', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.woff', '.woff2')


def hash_arquivo(caminho):
    with open(caminho, 'rb') as f:
        dados = f.read()
    # ignora CRLF x LF (o git no Windows converte), senão a versão mudaria sem o arquivo mudar
    if not caminho.endswith(BINARIOS):
        dados = dados.replace(b'\r\n', b'\n')
    return hashlib.sha1(dados).hexdigest()[:10]


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    os.chdir(RAIZ)
    paginas = sorted(p for p in os.listdir('.') if p.endswith('.html'))
    cache = {}
    faltando = set()

    def troca(m):
        caminho = m.group(2)
        if caminho not in cache:
            if not os.path.isfile(caminho):
                faltando.add(caminho)
                return m.group(0)
            cache[caminho] = hash_arquivo(caminho)
        return f'{m.group(1)}{caminho}?v={cache[caminho]}{m.group(3)}'

    textos = {}
    for p in paginas:
        with open(p, encoding='utf-8') as f:   # leitura normaliza CRLF para LF
            txt = f.read()
        textos[p] = META.sub('', REF.sub(troca, txt))

    # versão do site = hash das páginas (já com as URLs versionadas, sem o meta)
    total = hashlib.sha1()
    for p in paginas:
        total.update(p.encode() + textos[p].encode('utf-8'))
    versao = total.hexdigest()[:10]

    mudou = []
    for p in paginas:
        txt = textos[p].replace('<meta charset="UTF-8" />\n',
                                f'<meta charset="UTF-8" />\n<meta name="build-version" content="{versao}" />\n', 1)
        with open(p, encoding='utf-8') as f:
            antigo = f.read()
        if txt != antigo:
            with open(p, 'w', encoding='utf-8', newline='') as f:
                f.write(txt)
            mudou.append(p)

    with open('version.json', 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'v': versao}, f)
        f.write('\n')

    print(f'versão {versao} · {len(cache)} arquivos versionados · páginas alteradas: {", ".join(mudou) or "nenhuma"}')
    if faltando:
        print('ATENÇÃO, referências para arquivos que não existem: ' + ', '.join(sorted(faltando)), file=sys.stderr)


if __name__ == '__main__':
    main()
