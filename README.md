# GameDev AI Studio

Aplicativo Windows em desenvolvimento para três pessoas e quatro IAs construírem jogos juntas. Base: Codex App Server oficial, interface própria em português e coordenação persistente.

## Prévia 0.2

- A desenvolvedora SEMPRE consulta a coordenadora automaticamente, recebe a resposta e continua sua tarefa. Você acompanha a discussão na sala coletiva e recebe a resposta final no seu chat. Não precisa clicar para consultar nem escrever resumos.
- team_consult permite aprofundar a discussão, com limite de quatro consultas por tarefa. Sem consulta concluída a IA não consegue preparar propostas de código.
- Chats privados separados com desenvolvedora e coordenadora, mais sala coletiva. Histórico, decisões e sessões persistem.
- Catálogo e leitura do Roblox pelo MCP oficial. IA propõe; humano revisa diff e aplica.
- Escrita em ModuleScripts existentes de lugar local não publicado: reserva, comparação da fonte dentro do Studio, snapshots e auditoria.
- Fonte obsoleta é recusada. Resultado incerto mantém bloqueio, sem repetição automática.

Ainda é uma prévia local: não conecta PCs dos amigos nem habilita escrita em jogos publicados/Team Create. Não cria/exclui scripts, edita objetos ou faz backup integral do jogo. As duas IAs locais usam o login ChatGPT do computador, em processos/sessões separados.

## Abrir

Instalador: dist/GameDev AI Studio Setup 0.2.0.exe. Sem instalar: dist/win-unpacked/GameDev AI Studio.exe. Requer Codex autenticado via ChatGPT e MCP oficial Roblox neste PC.

1. Abra um lugar de teste no Studio e habilite o MCP oficial.
2. Em Recursos e reservas, busque Studios abertos e selecione o lugar.
3. Converse com a desenvolvedora: ela consulta a coordenadora automaticamente. Veja a discussão na sala da equipe. Para falar diretamente com a coordenadora, use Minha coordenadora.
4. Revise as propostas no histórico. Para testar escrita, indique que é um lugar local de teste, confira antes/depois e autorize a proposta específica.

A consulta entre IAs é automática. A revisão humana acima se refere à aplicação de código no Studio.

Dados do desktop ficam em %APPDATA%/gamedev-ai-studio/data. Atualizações preservam essa pasta. Após reiniciar, releia o script e gere uma proposta para a sessão atual. Uma operação incerta não é liberada por uma simples leitura.

## Desenvolvimento

Node >=24.13, pnpm e Codex. Dependências fixadas no lockfile.

- pnpm install
- pnpm desktop
- pnpm test
- pnpm test:codex
- node scripts/prove-app.mjs
- pnpm test:roblox ID-DO-STUDIO-DE-TESTE
- node scripts/prove-roblox-agent.mjs ID-DO-STUDIO-DE-TESTE
- pnpm dist:win

Provas de IA usam turnos reais da assinatura. A prova de escrita exige a fixture isolada ServerScriptService.GameDevGatewayTest; altera somente esse ModuleScript e restaura sua fonte por nova operação auditada. Não executar em jogo real. Testes comuns usam banco e bridge simulados explícitos.

[Requisitos](PRODUCT_SPEC.md) · [Pesquisa das bases](docs/REUSE_AUDIT.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Integração Roblox](docs/ROBLOX_INTEGRATION.md) · [Estado](docs/STATUS.md) · [Roteiro](docs/ROADMAP.md) · [Segurança](docs/SECURITY.md)

O repositório do aplicativo é privado. GitHub/Rojo não serão requisitos para os jogos. Licenças e créditos: THIRD_PARTY_NOTICES.md.
