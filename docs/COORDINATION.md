# Coordenadora, memória e fila — 0.9

## Uma coordenadora por equipe

Há uma coordenadora central e até três desenvolvedoras. A central possui uma instância de TeamCoordinatorRuntime; seus turnos são serializados. Sala coletiva e chats privados usam históricos separados com essa mesma função. No modo local também são serializados os turnos da coordenadora. Sessões auxiliares atendem pedidos de ajuda como desenvolvedoras, não como novas coordenadoras.

A consulta inicial continua automática e obrigatória antes de cada tarefa principal, ajuda e etapa retomada. Falha na consulta impede prosseguir. Não há controle humano para disparar a consulta entre as IAs. Uma ou duas desenvolvedoras podem trabalhar sem aguardar as demais.

## Ferramentas e memória comum

| Papel | Ferramentas guardadas |
|---|---|
| Desenvolvedora local | Consulta, catálogo, leitura, proposta |
| Desenvolvedora na equipe | Consulta, ajuda, estado, catálogo, leitura, proposta |
| Coordenadora local | Catálogo, leitura, leitura e revisão da memória |
| Coordenadora central | Catálogo, leitura, leitura e revisão da memória, reserva de etapa |
| Sessão de apoio | Catálogo e leitura |

Nenhuma IA recebe aplicação de código, execução Luau, MCP bruto ou shell. A coordenadora pode alterar dados de coordenação; o jogo permanece somente leitura para ela. Aplicação continua operação humana na central, limitada a ModuleScript existente em lugar local não publicado. Publicados/Team Create continuam somente leitura.

memory_write cria ou revisa decisões técnicas compartilhadas durante discussão coletiva/consulta de tarefa. O servidor exige contexto ativo, identidade válida, revisão esperada e identificador de repetição. Conflitos de revisão não substituem silenciosamente uma edição concorrente. Histórico anterior, autoria e correlação persistem. As tabelas antigas são preservadas na migração; decisões legadas começam na revisão 1. memory_read informa o canal e a permissão atual.

No chat privado, a gravação na memória comum é recusada no servidor. O humano pode registrar ou editar uma decisão deliberadamente na tela Memória. A memória da central é única, aparece nos três computadores por eventos e fica criptografada no perfil desktop. Este controle separa canais; a seleção do resumo técnico de uma tarefa privada continua dependendo da desenvolvedora e de suas instruções de privacidade.

## Reserva da etapa e retomada

work_reserve pertence à coordenadora e se vincula à desenvolvedora que está consultando: o modelo não escolhe outra identidade ou tarefa. IDs devem existir no catálogo atual. Um pedido reúne até 20 scripts e um nome de sistema. Mesmo sistema normalizado, mesmo script ou mesmo caminho geram exclusão. A reserva é temporária, sem donos permanentes. Leituras e discussão não são bloqueadas.

Se a coordenadora não reservar antecipadamente, studio_propose faz a mesma verificação determinística antes de criar a proposta. Ela não permite contornar a fila. Um pedido sem vez não produz operação preparada. O executor estaciona a tarefa, sem turnos repetidos de IA para esperar.

| Estado | Significado |
|---|---|
| granted | Desenvolvedora pode preparar a etapa após consulta e leitura |
| waiting | Aguarda pedidos anteriores que se sobrepõem |
| review | Proposta pronta, aguardando revisão humana |
| blocked | Escrita em andamento ou resultado incerto; transferência bloqueada |
| released / expired / canceled | Etapa encerrada; propostas antigas não ganham autorização nova |

FIFO é aplicado por ordem persistida aos pedidos que colidem; recursos independentes prosseguem. O prazo da etapa concedida é de 15 minutos, incluindo revisão. Ao terminar sem propostas pendentes, descartar pelo painel humano ou expirar, a próxima etapa estacionada recebe um novo taskId na mesma transação que concede a reserva. O root de correlação é preservado, sem duplicar a mensagem humana. O taskId antigo fica encerrado e suas ferramentas não voltam a funcionar. A retomada precisa de nova consulta e nova leitura antes de propor.

Ao reiniciar a central, trocar de referência, perder presença ou revogar acesso, etapas antigas não são repetidas silenciosamente. Aplicação/resultado incerto prevalece sobre prazo, desconexão e seleção: não passa a vez automaticamente. Reservas de planejamento e journal de escrita ficam em bancos distintos; o journal é consultado antes de conceder/transferir. CAS, versão de snapshot, reserva nativa, revisão de proteção e verificação posterior continuam obrigatórios.

## Interface e reprodução

O painel usa a altura da janela e painéis internos para listas. Removidos Desenvolvimento, o hero repetitivo e Liberdade para colaborar. Tarefas mostram o pedido do próprio humano, filtros e revisão pendente; colegas veem disponibilidade, sem títulos privados. Conversas mantêm mensagens roláveis e compositor visível. Equipe mostra uma coordenadora e três vagas. Recursos exibe autora, sistema, fila e revisão; catálogo atualiza a cada 20 segundos enquanto a tela estiver aberta, sem iniciar turnos de IA ociosa. Memória tem edição otimista e histórico. Backups mostram contadores, busca, SHA-256 e conferência de integridade, mantendo restauração em cópia separada.

Comandos: pnpm test; pnpm test:workspace:ui; pnpm test:coordinator; node scripts/prove-team-coordinator.mjs; pnpm test:team:roblox; pnpm test:recovery --encrypted. O harness representa revisão humana somente em fixtures isoladas. Evidências em .local nunca devem ir ao Git. Simulações de Studio/processos não validam Team Create nem os computadores e contas dos amigos.
