# Havaianas Aura · Dia das Mães · peças de PDV (75 LAB)

Apresentação em HTML das 10 peças de PDV para o lançamento de Havaianas Aura no Dia das Mães:
conceito no ChatGPT, modelagem 3D, artes planificadas e render, do DTC ao B2B.

- Ao vivo: https://projetos.75lab.com.br/havaianas-dia-das-maes-75lab/
- PDF: `havaianas-dia-das-maes-75lab.pdf` (uma página por botão; a capa leva ao HTML)

## Como refazer

```bash
python3 fonte/montar.py                 # renders, conceitos e artes do projeto 3D -> assets/pecas
bash fonte/sincronizar.sh <pasta>       # sobe a versão (cache) e copia para a prévia
node fonte/gerar-pdf.mjs                # PDF a partir da prévia em http://localhost:4741/
```

O projeto 3D fica em `~/havaianas-dia-das-maes-2027` (Blender, um por vez pela `ferramentas/blender_fila.sh`).
