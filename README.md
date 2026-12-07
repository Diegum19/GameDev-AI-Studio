# GameDev AI Studio

Aplicativo Windows em desenvolvimento para três pessoas e quatro IAs construírem jogos juntas. Base: Codex App Server oficial, interface própria em português e coordenação persistente.

## Prévia 0.3

- A desenvolvedora SEMPRE consulta a coordenadora automaticamente, recebe a resposta e continua sua tarefa. Você acompanha a discussão na sala coletiva e recebe a resposta final no seu chat. Não precisa clicar para consultar nem escrever resumos.
- team_consult permite aprofundar a discussão, com limite de quatro consultas por tarefa. Sem consulta concluída a IA não consegue preparar propostas de código.
- Chats privados separados com desenvolvedora e coordenadora, mais sala coletiva. Histórico, decisões e sessões persistem.
- Modo equipe: central, até três integrantes, convites de uso único, revogação, presença e fila persistente. Cada PC executa sua desenvolvedora com o próprio login nativo; a coordenadora fica na central.
- team_ask_peer entrega pedidos de ajuda automaticamente. A colega também consulta a coordenadora antes de responder. Uma sessão de apoio atende colegas mesmo enquanto a tarefa principal está ocupada.
- Catálogo e leitura do Roblox pelo MCP oficial. IA propõe; humano revisa diff e aplica.
- Escrita em ModuleScripts existentes de lugar local não publicado: reserva, comparação da fonte dentro do Studio, snapshots e auditoria.
- Fonte obsoleta é recusada. Resultado incerto mantém bloqueio, sem repetição automática.

O protocolo de equipe foi validado em três processos separados no mesmo PC, inclusive com três desenvolvedoras e uma coordenadora Codex real. Isso não valida três máquinas físicas ou as contas dos amigos. Conexões remotas exigem HTTPS por rede privada; o Tailscale local está instalado, mas sem login. No modo equipe, escrita no Roblox permanece bloqueada. O modo local mantém a escrita de teste validada em 0.2. Não há criação/exclusão de scripts, objetos ou backup integral.

## Abrir

Instalador: dist/GameDev AI Studio Setup 0.3.0.exe. Sem instalar: dist/win-unpacked/GameDev AI Studio.exe. Requer Codex autenticado via ChatGPT; leitura do Roblox requer também o MCP oficial. O runtime Codex ainda não está incluído no instalador.

Para colaboração, abra **Equipe e conexão**. Um PC cria a central; os outros entram com endereço HTTPS privado e convite individual. Mantenha o aplicativo aberto na central. O assistente não configura a rede automaticamente nesta versão. [Conexão e evidências](docs/TEAM_NETWORK.md).

Para o modo local de teste do Roblox:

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
- pnpm test:team
- pnpm test:team:codex
- pnpm test:team:ui
- node scripts/prove-roblox-agent.mjs ID-DO-STUDIO-DE-TESTE
- pnpm dist:win

Provas de IA usam turnos reais da assinatura. test:team simula respostas de IA, mas usa HTTP e três processos reais; test:team:codex usa modelos reais e o login local nos três executores, sem simular as contas dos amigos. test:team:ui abre Electron oculto com dados/respostas de teste. Relatórios ficam em .local. A prova de escrita exige a fixture isolada ServerScriptService.GameDevGatewayTest; altera somente esse ModuleScript e restaura sua fonte por nova operação auditada. Não executar em jogo real.

[Requisitos](PRODUCT_SPEC.md) · [Pesquisa das bases](docs/REUSE_AUDIT.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Integração Roblox](docs/ROBLOX_INTEGRATION.md) · [Estado](docs/STATUS.md) · [Roteiro](docs/ROADMAP.md) · [Segurança](docs/SECURITY.md)

O repositório do aplicativo é privado. GitHub/Rojo não serão requisitos para os jogos. Licenças e créditos: THIRD_PARTY_NOTICES.md.
