# Equipe dinâmica e painel — prévia 0.6

Uma, duas ou três desenvolvedoras podem trabalhar. A coordenadora fica na central e é consultada automaticamente antes de cada tarefa principal e de cada ajuda. Nenhum botão humano inicia essa consulta. Manter a central aberta é necessário para a equipe; os outros dois PCs não são obrigatórios.

## Estados e uso dos modelos

O painel distingue PC desconectado, IA ociosa, tarefa na fila, tarefa própria em execução, ajuda em execução e trabalho/ajuda simultâneos. São metadados convencionais do servidor: nomes, presença e quantidades. Eles não garantem login, cota ou disponibilidade do provedor. O login nativo do Codex é verificado ao iniciar uma tarefa; a interface passa a refletir essa verificação sem exigir um clique adicional.

Ociosa significa sem tarefa própria ativa; a IA pode receber um pedido técnico e ajudar automaticamente, após consultar a coordenadora. O apoio é uma sessão separada e só tem leitura do Studio. Uma desenvolvedora ocupada também pode ajudar por essa sessão sem abandonar seu chat. Não há chamada de modelo por temporizador para gerar conversas artificiais. Heartbeats, fila, presença e interface são operações determinísticas.

Ajuda auto prioriza a menor fila de ajuda, depois quem não está em tarefa própria e quem tem menos trabalho aguardando. Não há propriedade permanente de sistemas ou redistribuição do pedido privado do humano. Offline não impede a tarefa das colegas; a ausência de ajuda retorna available=false e orientação explícita para continuar com a coordenadora, sem supor resposta.

## Desconexão e correlação

Heartbeat permanece em 15 segundos; a presença expira em 45 segundos, com manutenção a cada cinco segundos e reconciliação antes de reclamar uma tarefa. Desconexão explícita, expiração, revogação ou encerramento da tarefa de origem interrompem a ajuda pendente. Expirar ajuda não transfere silenciosamente a mesma operação para outra IA. Pedidos concluídos ou indisponíveis têm resultado persistente associado a autora/tarefa/payload; repetir o identificador não agenda outro turno. O prazo máximo de ajuda permanece 150 segundos.

Validações internas de uma requisição longa não renovam presença: uma conexão HTTP em espera não pode manter um PC morto como online. Consultas em voo revalidam a tarefa antes e depois da resposta; resposta tardia não é publicada como orientação válida. Ao reiniciar, ajuda órfã é recusada antes de iniciar um novo turno, e tarefas já iniciadas não são repetidas automaticamente.

Um modelo que já iniciou um turno pode terminar localmente após perda de rede. O resultado antigo é recusado; não se promete cancelamento instantâneo do processamento remoto. Memória e fila principal convencional persistem. As reservas/journal do gateway são independentes: desconectar alguém não remove reserva de resultado incerto nem autoriza sobrescrita. Proposta de autora/tarefa interrompida não é aplicada.

## Painel

Painel inicial mostra quem trabalha, quem está ociosa/conectada, tarefas do próprio humano, propostas aguardando revisão e decisões compartilhadas. O clique em uma tarefa abre seu chat de origem; o clique em proposta abre a revisão real. Títulos e conteúdo de tarefas privadas das colegas não são acrescentados ao roster ou ao painel. O cartão de coordenação é um indicador agregado de atividade, sem transcrever chats privados. O gráfico decorativo representa os papéis e não afirma que quatro modelos estejam ativos.

Os temas e os estados vazios funcionam sem dados fictícios no produto. A prova visual usa IA, login e Studio simulados explicitamente, com Electron, HTTP e executores locais reais. Capturas desse teste não comprovam modelos ou Roblox reais.

## Evidências reproduzíveis

- 77 testes convencionais aprovados, incluindo treze cenários novos de disponibilidade, ausência/retorno de colega, prioridade, timeout, persistência, privacidade, consulta tardia e reserva preservada.
- Prova com Codex real e um executor: consulta à coordenadora, indisponibilidade explícita de colegas, tarefa concluída no chat de origem, nenhuma ajuda agendada.
- Prova com Codex real e dois executores: uma tarefa principal, colega ociosa ajuda com consulta obrigatória, resultado retorna à origem. Todos usam somente o login ChatGPT local autorizado; não valida contas/PCs independentes.
- Prova em três processos com IA simulada e regressão de interface preservadas. Testes determinísticos cobrem duas/ três tarefas simultâneas, inclusive ajuda entre desenvolvedoras ocupadas.
- Prova Electron do novo painel: uma trabalhando/duas offline, uma trabalhando/uma ociosa/uma offline, duas trabalhando/uma ociosa, retorno à ociosidade, chats particulares e ausência de rolagem horizontal em 1000/1280/1440 pixels. Cores dos temas verificadas no renderer e capturas inspecionadas.

Comandos: pnpm test; pnpm test:team:availability:ui; node scripts/prove-team.mjs --workers=3; node scripts/prove-team.mjs --real --workers=1; node scripts/prove-team.mjs --real --workers=2. As provas reais usam turnos da assinatura existente. Relatórios e capturas ficam somente em .local, fora do Git.

Team Create/publicados permanecem somente leitura. Backup integral, restauração humana por versão, objetos, sistemas protegidos/dependências, vários jogos isolados, runtime integrado e rede física com contas dos amigos continuam no roteiro; não foram liberados por esta etapa.
