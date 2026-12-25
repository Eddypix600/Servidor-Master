# 👑 KeyServ Urbanix — Guia do criador (Eddypix600_)

É aqui que nascem os passes GOLD. O serviço corre na TUA máquina (Termux) e
sincroniza com o servidor principal (Render) — que só conhece **hashes**,
nunca os códigos verdadeiros.

```
┌─────────────────────┐         hashes + estados        ┌──────────────────────┐
│  TERMOX (só teu)    │  ──── "Enviar passes" ───────►  │  RENDER (público)    │
│  keyserv/server.mjs │  ◄─── "Puxar ligações" ──────   │  server.mjs          │
│  códigos verdadeiros│                                 │  só hashes + tokens  │
└─────────────────────┘                                 └──────────────────────┘
                                                          ▲
                                            o jogo valida aqui 24h/dia
```

## 1. Arrancar o teu serviço (Termux)

```
cd urbanix
node keyserv/server.mjs
```

No primeiro arranque cria `keyserv/config.json` com uma **senha de admin**
(aparece no ecrã — guarda!). O painel fica em `http://localhost:8787`.

## 2. Criar um passe para uma pessoa

1. Abre o painel → senha → **“✨ Gerar passe GOLD para uma pessoa”**
2. Escreve o nome da pessoa, quantos passes e quantos aparelhos (1 = anti-partilha).
3. Copia o código `GOLD-XXXX-XXXX` e envia-lho **só a ela**.

O registo verdadeiro fica em `keyserv/passes.json` — nunca partilhes este ficheiro.

## 3. Ligar os servidores principais (pareamento — SEM variáveis de ambiente)

Funciona com **qualquer número de servidores, em qualquer máquinas** — Render,
VPS, Termux de amigo, PC em casa. No arranque, cada servidor **sem pareamento**
mostra nos seus **logs**:

```
👑 PAREAMENTO GOLD — código: PKU4AY
```

No painel do Termux, secção **“🔗 Parear um servidor principal (uma vez só)”**:
1. Endereço do servidor (ex.: `https://urbanix-xxx.onrender.com`)
2. O código 👑 dos logs dele (6 caracteres)
3. **🔗 Parear servidor** — a tua chave e o segredo universal (gerados
   automaticamente neste aparelho, em `keyserv/config.json`) são instalados lá.

Depois disto, **nunca mais tocas naquele servidor**. Usa
**“🔄 Sincronizar passes com TODOS os servidores”** (endereços um por linha)
sempre que criares ou revogares passes. Como o segredo universal é o mesmo em
todos, **ativa numa máquina e joga GOLD em qualquer outra**.

> Alternativa avançada (não precisas): variáveis de ambiente `GOLD_SYNC_KEY` +
> `GOLD_TOKEN_SECRET` no servidor também funcionam. Se ambos existirem, o env
> manda. Um servidor **já pareado recusa novo pareamento** — para trocar,
> apaga o `gold-passes.json` dele (ou novo deploy).

## 4. O que a pessoa faz no jogo

Na build GOLD, menu → **“👑 Tem um passe GOLD?”** → escreve o teu endereço
(o do Render, ex. `https://urbanix-xxx.onrender.com`) + o código → **👑 Ativar**.
O aparelho dela fica preso ao passe: partilhar o código **não dá GOLD a ninguém mais**.

## 5. Gerir

- **Revogar** → a pessoa perde o GOLD na próxima validação (online, ao entrar).
- **Desbloquear aparelho** → para quando ela muda de telemóvel.
- **⬇️ Puxar ligações** → traz do Render quem ativou o quê, se ativares
  aparelhos por lá (ex. alguém ativou quando o teu Termux estava desligado).

## 6. 🌐 Rede Urbanix — servidores que se conhecem entre si

Cada servidor pode estar na **sua própria máquina** (ping baixo para quem está perto).
No painel do Termux: **“🔄 Sincronizar passes com TODOS os servidores”** mantém
os endereços; ao lado, o botão da **rede** (ou `rede-atualizar`) faz o hub:
1. Consulta **todos** os servidores (estado: jogadores, versão, pareamento)
2. Junta o mapa completo de nós
3. **Distribui a todos** — cada servidor passa a conhecer os outros

No jogo, o estado da rede aparece em `/api/rede` de cada servidor.
Secção opcional por servidor: **“Exigir rede?”** (ver abaixo) — sem mapa há
mais de 30 min, o servidor **recusa entradas em vez de funcionar offline**.

## 7. ⚙️ Configuração local de cada servidor (antes de pôr online)

Quem monta um servidor em qualquer máquina abre no browser da própria máquina:

```
http://localhost:PORTA/admin-local
```

Lá se vê o estado GOLD (pareado ou não + código 👑), define-se o **nome do
anfitrião** (aparece na rede) e escolhe-se **“Exigir rede?”**. De outra máquina,
pede o **PIN** (aparece nos logs do arranque: `🔧 Configuração local … PIN: XXXXXX`).
Da própria máquina não precisa de PIN. As definições ficam em `server-config.json`.

## 8. 👑 O teu passe de DONO

No painel do Termux tens a caixa **“Passe de DONO”** — gera o passe marcado
**dono** só para ti. Quem entra com um passe DONO fica com o distintivo
**👑 DONO** (em vez de GOLD) visível a todos. O servidor confirma: um passe
normal **nunca** consegue o distintivo DONO, mesmo que o look o traga.

## Segurança

| O que | Onde está | Quem vê |
|---|---|---|
| Códigos verdadeiros | `keyserv/passes.json` (Termux) | só tu |
| Senha de admin + segredo dos tokens | `keyserv/config.json` (Termux) | só tu |
| Hashes + aparelho ligado | `gold-passes.json` (Render) | ninguém consegue voltar ao código |
| Chave de sincronização | `GOLD_SYNC_KEY` (env do Render) + teu painel | só tu |

Quem roubar o zip do jogo não encontra códigos nem hashes úteis: sem o teu
serviço a assinar, não há GOLD. Um join com look falso é limpo pelo servidor.
