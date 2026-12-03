# MHW Build Planner

Planejador de builds para **Monster Hunter: World** (e Iceborne) — catálogo de itens, detalhes de monstros, builds prontas e montagem de sets com cálculo de habilidades em tempo real.

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-orange)
![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?logo=vite)

---

## ✨ Funcionalidades

| Página | Descrição |
|--------|-----------|
| **Início** | Portal com cards de navegação para Catálogo, Builds Prontas e Planejador |
| **Catálogo (items.html)** | Busca unificada (monstros, itens, armas), filtros por categoria/subcategoria, paginação, detalhe do item com: receita, como obter (por rank), itens que usam este material, drops por monstro/rank, gem legend |
| **Detalhe do Monstro** | Partes quebráveis com % por rank (Baixo/Alto/Mestre), talhas por rank, ícone, fraquezas, localização |
| **Builds Prontas** | Seleção por tipo de arma → arma específica → lista de materiais necessários agrupados com fontes (quebrar/cortar/talha) |
| **Planejador** | Montagem de build: arma, 5 peças de armadura, amuleto, decorações (slots 1–4). Cálculo de skills em tempo real, resumo de slots, persistência no localStorage (salvar/carregar/resetar builds) |

---

## 🎯 Destaques Técnicos

- **TypeScript estrito** (`noEmit`, `isolatedModules`, `strict`)
- **Vite multi-page** (5 entry points) com build otimizado
- **Dados offline** (Kiranico pt-BR) — 94 monstros, 3.580+ itens, 20+ categorias
- **Mapa reverso `ITEM_DROPPED_BY`** — "De qual monstro dropa" instantâneo
- **Part breaks & carves por rank** — porcentagens reais de drop
- **Gem Legend** — categorias de joias (Attack, Element, Status, Utility, Defense) com cores
- **Loading bar** animada em todas as páginas
- **Segurança**: CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
- **Acessibilidade**: ARIA labels, foco visível, navegação por teclado
- **Font**: Arial Black (sem dependências externas de font)

---

## 🚀 Início Rápido

```bash
# 1. Clone
git clone https://github.com/PretoZuim/mh.git
cd mh

# 2. Instale dependências
npm install

# 3. Desenvolvimento (hot reload)
npm run dev
# → http://127.0.0.1:5173

# 4. Build de produção
npm run build
# → pasta dist/ pronta para deploy estático (Netlify, Vercel, GitHub Pages, etc.)
```

---

## 📁 Estrutura do Projeto

```
mhwbuild/
├── public/                 # Assets estáticos (servidos em /)
│   ├── img/               # Imagens: armor, weapons, monsters, cards, bg
│   └── items-data.js      # Catálogo bruto (Kiranico)
├── src/                   # TypeScript (ES modules)
│   ├── types.ts           # Interfaces compartilhadas
│   ├── data.ts            # Carregamento de dados, utilitários, ITEM_DROPPED_BY
│   ├── items.ts           # Lógica do catálogo + detalhe do item
│   ├── monster-detail.ts  # Página de monstro (partBreaksByRank, carvesByRank)
│   ├── builds.ts          # Builds prontas
│   └── app.ts             # Planejador (skills, slots, persistence)
├── tools/                 # Scripts de scraping (referência)
├── *.html                 # 5 entry pages
├── *.css                  # Estilos por página
├── vite.config.ts         # Config multi-page + copy public
├── tsconfig.json
└── package.json
```

---

## 🧪 Scripts Disponíveis

| Comando | Ação |
|---------|------|
| `npm run dev` | Inicia Vite dev server (HMR) |
| `npm run build` | Type-check (`tsc`) + build produção (`vite build`) |
| `npm run preview` | Preview do build de produção localmente |

---

## 📦 Dados (Kiranico)

Os dados vêm do **Kiranico MHW (pt-BR)** e incluem:

- **Monstros**: 94 (base + Iceborne)
- **Itens**: 3.580+ (armas, armaduras, materiais, decorações, consumíveis, etc.)
- **Categorias**: weapons, armor, materials, decorations, consumables, tools, etc.
- **Subcategorias**: great-sword, helmet, ore, gem, etc.
- **Ranks**: low, high, master (MR)
- **Part breaks**: parte, ação (Quebrar/Cortar), recompensas com %
- **Carves**: fonte (Body, Tail, Head...), recompensas com %

> `items-data.js` é copiado para `public/` e carregado via `window.CATALOG_DATA` no boot.

---

## 🔒 Segurança

Todas as páginas incluem headers via `<meta http-equiv>`:

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://cdn.kiranico.net; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';">
<meta http-equiv="X-Content-Type-Options" content="nosniff">
<meta http-equiv="X-Frame-Options" content="DENY">
<meta http-equiv="Referrer-Policy" content="strict-origin-when-cross-origin">
<meta http-equiv="Permissions-Policy" content="accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()">
```

---

## 🎨 Personalização

### Cores de Rank (CSS Variables)
```css
:root {
  --rank-low:    #e0a35a;
  --rank-high:   #b58cff;
  --rank-master: #c77dff;
  --gold:        #e0a35a;
}
```

### Gem Legend (categorias de joias)
Definido em `src/data.ts` → `GEM_CATEGORIES` com cores e ícones por tipo.

---

## 📄 Licença

MIT — uso livre, modificação e distribuição permitidas.  
Dados de monstros/itens © Capcom / Kiranico (uso educacional/fã).

---

## 🤝 Contribuindo

1. Fork o repo
2. Crie uma branch: `git checkout -b feature/nome`
3. Commit: `git commit -m "feat: descrição"`
4. Push: `git push origin feature/nome`
5. Abra um Pull Request

---

## 🔗 Links Úteis

- [Kiranico MHW (pt-BR)](https://mhw.kiranico.com/pt)
- [Vite Docs](https://vitejs.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

> Feito com ❤️ para caçadores de Monster Hunter: World.