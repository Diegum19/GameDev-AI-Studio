# Continuidade — prévia 0.3, 07/12/2026

## Decisões de Diego

A desenvolvedora SEMPRE consulta a coordenadora automaticamente. O humano não encaminha mensagens nem aciona a consulta. Há ajuda entre colegas, sala coletiva, chat privado da desenvolvedora e chat privado separado da coordenadora. Três humanos/quatro papéis de IA, sem divisão permanente de sistemas. Como os amigos estão indisponíveis, Diego autorizou simular os PCs para avançar.

## Implementado e validado

- Proteção local 0.2 preservada: MCP oficial, catálogo/leitura, diff, snapshots, journal, comparação no callback UpdateSourceAsync e aplicação humana apenas em ModuleScript existente de lugar local não publicado.
- Central separada, três integrantes, convites de dez minutos, escopos humano/executor, revogação, presença, fila SQLite, correlação e proteção por boot/geração.
- Executor por PC e uma coordenadora na central, com autenticação nativa local do Codex. Nenhuma credencial ChatGPT compartilhada.
- Consulta inicial obrigatória, discussão adicional e team_ask_peer. A colega consulta a coordenadora antes de ajudar e devolve a resposta automaticamente.
- Sessão de apoio sem ferramentas atende colegas enquanto a desenvolvedora trabalha; teste de pedidos cruzados passou sem deadlock.
- Tela Equipe e conexão: criar central/entrar, endereço, convites, integrantes, revogação e reconexão. Presença do PC não é apresentada como login Codex verificado.
- Modo equipe limitado a conversa/planejamento: APIs de proposta/aplicação e gateway Roblox de agentes bloqueados.

35 testes convencionais passaram, incluindo recusa de iniciar modelos sem login ChatGPT (sem fallback para API paga). A prova em três processos separados passou com IA simulada e com Codex real. Na prova real, a desenvolvedora de Diego consultou a coordenadora e pediu ajuda às duas colegas; ambas também consultaram a coordenadora; a conclusão voltou ao chat privado. Todos os processos usaram o login local de Diego, em um PC físico. Isso não valida as contas ou PCs dos amigos. A prova da interface Electron com dados/respostas de teste passou: criar central, convite, três integrantes, quatro cartões, consulta/ajuda e retorno aos chats.

Relatórios detalhados em .local: team-simulation-proof.json, team-real-proof.json e team-ui-proof.json. Scripts reproduzíveis em scripts/prove-team*. Sem segredos/bancos privados no Git. A prova de escrita Roblox 0.2 foi feita anteriormente apenas na fixture GameDevGatewayTest e sua fonte foi restaurada; esta fase de rede não alterou o Studio.

Instalador NSIS 0.3.0 gerado. Smoke do executável empacotado passou duas vezes: central online, SQLite, login ChatGPT, somente três ferramentas do gateway de conversação, escrita desabilitada e identidade preservada após reiniciar. Os 25 arquivos de runtime/interface do ASAR correspondem ao código atual (manifesto comparado pelos campos relevantes, pois o builder o transforma). Não instalamos o programa no perfil real do usuário. SHA-256 do instalador: `8873753EF77B03D05A3115811F3774AA635C33523F8BBF019D9DB6BAD344B8C5`.

## Rede e limites

Tailscale 1.106.4 está instalado e retornou NeedsLogin, sem peers conectados. Não configuramos rede global, login, Funnel ou portas públicas. TeamHub escuta somente em loopback; TeamClient exige HTTPS para outros computadores. [Procedimento e evidências](TEAM_NETWORK.md).

Ainda falta validar três máquinas físicas/contas individuais e proxy HTTPS privado. O instalador depende do Codex autenticado instalado em cada PC; login/rede guiados e runtime integrado pendem. Credenciais/bancos não têm DPAPI/criptografia nesta prévia. O resumo técnico é produzido por IA e não garante omissão perfeita de todo dado pessoal.

Jogos publicados/Team Create continuam somente leitura. GetDebugId é identidade de sessão local, não distribuída. Pendentes: objetos, criação/exclusão, dependências avançadas, recuperação definitiva de resultados incertos e backup integral. Não liberar escrita distribuída com base na prova de mensagens.

## Repositório

Diegum19/GameDev-AI-Studio deve permanecer privado. Histórico de Diego preservado. O Git local não tem credencial direta; envio pelo conector GitHub, comparação da árvore e importação do objeto de commit por SHA. Dados, provas e instaladores ficam fora do Git.
