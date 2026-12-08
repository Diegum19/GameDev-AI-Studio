# GameDev AI Studio

Aplicativo Windows em desenvolvimento para três pessoas e quatro IAs construírem jogos juntas. Base: Codex App Server oficial, interface própria em português e coordenação persistente.

## Prévia 0.9

- Uma única coordenadora para toda a equipe; o chat privado conversa com essa mesma coordenadora. Ela consulta o Studio sem alterar o jogo e pode manter a memória compartilhada automaticamente.
- Memória com autoria, revisões, histórico, edição otimista e atualização comum para os integrantes. Chats privados não publicam decisões automaticamente.
- Fila temporária por sistema e scripts: quem aguarda retoma com nova consulta e leitura. Propostas e resultados incertos continuam sujeitos às proteções de escrita.
- Interface com altura de aplicativo, listas internas, tarefas com pedidos reais e filtros. Removidos Desenvolvimento e os textos repetitivos do painel. Equipe, conversas, recursos e backups revisados.
- [Funcionamento, limites e reprodução](docs/COORDINATION.md). Instalador local: dist/GameDev AI Studio Setup 0.9.0.exe. Atualização manual preserva o perfil.

### Fundação 0.8

- Espaços de jogos isolados no desktop: bancos, conversas, sessões, equipes, backups, chaves e tokens separados. Trocar encerra o backend anterior e exige selecionar o Studio novamente. A associação de um lugar publicado bloqueia outro lugar no mesmo espaço.
- Dados do aplicativo criptografados em disco: SQLite funciona em memória, com journal AES-GCM durável, transações, lock do sistema e checkpoint. Migração conserva identidade, rowids e bloqueios incertos; os exemplares antigos também são protegidos. Cada jogo tem chave protegida pelo Windows. Credenciais nativas do Codex continuam com o Codex.
- Assistente **Começar e conectar**: diagnóstico, login oficial com código do dispositivo, ajuda MCP, login Tailscale e compartilhamento privado somente do hub. Encaminhamentos existentes são preservados; teste HTTPS local não é validação do PC do amigo.
- Codex CLI oficial 0.172.0 incluído, sem modificar o executável. Pacote conferido por SHA-512 e executável por SHA-256; sem voz, shell auxiliar ou recursos opcionais redistribuídos.
- Editor com busca, contagem de linhas, rascunhos recuperáveis com revisão otimista, indícios textuais de dependências e proteção adicional de recursos/contratos. Aplicar recurso protegido exige outra revisão humana atual. Não comprova compatibilidade semântica.
- Janela mínima de 720 px, temas e páginas novas de jogos/conexão. [Guia e limites](docs/SETUP_SECURITY.md). [Critérios que ainda faltam](docs/READINESS.md).

### Recuperação existente desde a 0.7

- Backups completos de arquivos de lugar .rbxl/.rbxlx: importação humana, hash, cópias imutáveis e restauração como novo arquivo, preservando o original. O arquivo precisa estar salvo; dados de jogadores, outros lugares e arquivos externos referenciados têm escopo separado.
- Histórico e restauração revisada de ModuleScripts existentes, com identidade da sessão, diff, reserva, CAS e nova auditoria. Restaurar uma fonte antiga não revalida propostas preparadas antes dela. Team Create/publicados continuam somente leitura.
- [Recuperação e evidências](docs/RECOVERY.md) · [O que falta para ficar pronto](docs/READINESS.md).

- Trabalhe com uma, duas ou três desenvolvedoras online. Ociosidade e desconexão são estados distintos; não é preciso esperar os três amigos. Ajuda automática prioriza quem está livre. Sem colega disponível, a desenvolvedora continua com a coordenadora e registra a pendência, sem inventar resposta.
- Novo painel inicial com equipe, atividade, suas tarefas, propostas e memória. Temas claro/escuro e layout adaptado à largura da janela. Contadores vêm do estado do aplicativo; títulos privados de colegas não aparecem no painel.
- Turnos de IA são iniciados por tarefas e pedidos de ajuda, sem conversas disparadas por temporizador em agentes ociosos. [Funcionamento e evidências](docs/TEAM_AVAILABILITY.md).

- A desenvolvedora SEMPRE consulta a coordenadora automaticamente, recebe a resposta e continua sua tarefa. Você acompanha a discussão na sala coletiva e recebe a resposta final no seu chat. Não precisa clicar para consultar nem escrever resumos.
- team_consult permite aprofundar a discussão, com limite de quatro consultas por tarefa. Sem consulta concluída a IA não consegue preparar propostas de código.
- Chats privados separados com desenvolvedora e coordenadora, mais sala coletiva. Histórico, decisões e sessões persistem.
- Modo equipe: central, até três integrantes, convites de uso único, revogação, presença e fila persistente. Cada PC executa sua desenvolvedora com o próprio login nativo; a coordenadora fica na central.
- team_ask_peer entrega pedidos de ajuda automaticamente. A colega também consulta a coordenadora antes de responder. Uma sessão de apoio atende colegas mesmo enquanto a tarefa principal está ocupada.
- Catálogo e leitura do Roblox pelo MCP oficial. IA propõe; humano revisa diff e aplica.
- Escrita em ModuleScripts existentes de lugar local não publicado: reserva, comparação da fonte dentro do Studio, snapshots e auditoria.
- Fonte obsoleta é recusada. Resultado incerto mantém bloqueio, sem repetição automática.
- As quatro IAs leem o Studio de referência compartilhado pela central. Desenvolvedoras propõem; coordenadora e apoio só leem. Propostas identificam autora, tarefa e sessão, com diff e snapshots.
- Só o humano da central seleciona o Studio e aplica propostas. Escrita limitada a ModuleScript local de teste, sem escrita distribuída/Team Create.
- Laboratório Team Create: diagnóstico somente leitura e 12 cenários de conflitos simulados, com rótulos separados e relatórios persistentes. No laboratório cloud real, fontes e GUIDs sobreviveram à transição de sessão; Drafts/UniqueId ficaram desconhecidos por restrição do MCP. Escrita cloud continua bloqueada. [Evidências e critérios](docs/TEAM_CREATE_VALIDATION.md).

O fluxo passou com três executores em processos separados, quatro papéis Codex reais e um Studio local real. Três desenvolvedoras propuseram sobre a mesma fonte; a aplicação representada pelo teste aceitou uma proposta e recusou as duas obsoletas. Isso não valida três máquinas físicas, contas dos amigos ou Team Create. Conexões remotas exigem HTTPS privado; Tailscale local está sem login. Criação/exclusão de scripts e operações de objetos continuam pendentes. O backup integral do arquivo salvo já está disponível.

## Abrir

Instalador: dist/GameDev AI Studio Setup 0.8.0.exe. Sem instalar: dist/win-unpacked/GameDev AI Studio.exe. Requer Codex autenticado via ChatGPT; Roblox requer também o MCP oficial na central. O runtime Codex acompanha este instalador e usa o login nativo individual.

Para colaboração, abra **Equipe e conexão**. Um PC cria a central; os outros entram com endereço HTTPS privado e convite individual. Mantenha o aplicativo aberto na central. Use **Começar e conectar** para preparar a conta e compartilhar somente o hub por Tailscale Serve privado. Login e acesso da rede exigem a conta do próprio usuário. [Conexão e evidências](docs/TEAM_NETWORK.md).

Na central, abra **Recursos e reservas**, selecione o Studio para compartilhar com a equipe e peça uma tarefa à desenvolvedora. Ela consulta a coordenadora, lê o código e pode propor. Revise autoria, motivo, diff e versões antes de aprovar. Só habilite alterações em lugar local de teste. Os amigos acompanham a mesma referência e não aplicam no Studio próprio. [Integração das quatro IAs](docs/TEAM_ROBLOX.md).

Para o modo local de teste do Roblox:

1. Abra um lugar de teste no Studio e habilite o MCP oficial.
2. Em Recursos e reservas, busque Studios abertos e selecione o lugar.
3. Converse com a desenvolvedora: ela consulta a coordenadora automaticamente. Veja a discussão na sala da equipe. Para falar diretamente com a coordenadora, use Coordenadora da equipe.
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
- pnpm test:team:availability:ui
- pnpm test:team:codex --workers=1
- pnpm test:team:codex --workers=2
- pnpm test:team:roblox
- pnpm test:team:roblox:codex --studio=ID-DO-STUDIO-DE-TESTE
- pnpm test:teamcreate
- pnpm test:recovery
- pnpm test:recovery:ui
- pnpm test:recovery:studio --manifest=CAMINHO-DO-MANIFESTO-DA-FIXTURE
- pnpm test:teamcreate:read --studio=ID [--script=ID]
- node scripts/prove-team-roblox.mjs --real --readonly-cloud --studio=ID-DO-LABORATORIO
- node scripts/prove-roblox-agent.mjs ID-DO-STUDIO-DE-TESTE
- pnpm dist:win

Provas de IA usam turnos reais da assinatura. test:team simula respostas de IA, mas usa HTTP e três processos reais; test:team:codex usa modelos reais e o login local nos três executores, sem simular as contas dos amigos. test:team:ui abre Electron oculto com dados/respostas de teste. Relatórios ficam em .local. A prova de escrita exige a fixture isolada ServerScriptService.GameDevGatewayTest; altera somente esse ModuleScript e restaura sua fonte por nova operação auditada. Não executar em jogo real.

[Requisitos](PRODUCT_SPEC.md) · [Pesquisa das bases](docs/REUSE_AUDIT.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Integração Roblox](docs/ROBLOX_INTEGRATION.md) · [Estado](docs/STATUS.md) · [Roteiro](docs/ROADMAP.md) · [Segurança](docs/SECURITY.md)

O repositório do aplicativo é privado. GitHub/Rojo não serão requisitos para os jogos. Licenças e créditos: THIRD_PARTY_NOTICES.md.

test:team:roblox simula IA/Studio, com HTTP e três processos reais. A variante :codex exige GameDevTeamGatewayTest com marcador de fixture em Studio local não publicado: usa quatro papéis Codex reais, representa a revisão humana pelo harness e restaura o módulo por operação auditada. Não cria a fixture automaticamente nem deve ser usada em jogo real. A prova desta etapa removeu ao final apenas a fixture criada por nós, devolvendo a Baseplate sem scripts.
