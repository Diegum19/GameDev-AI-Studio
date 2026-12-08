# Controles e limites — 0.7

- Backup guarda o arquivo salvo inteiro como dado, com escrita exclusiva, fsync e SHA-256. Restauração integral gera cópia separada; corrupção/incompletude bloqueiam exportação. Fonte de script restaurada exige nova revisão, mesma identidade, CAS e revisão do histórico. Nada libera incerteza ou escrita cloud. Cofre não é criptografado nem cobre arquivos externos/DataStores. [Escopo e provas](RECOVERY.md).

- Presença e resultados de ajuda não contêm títulos/conteúdo de chats privados das colegas. Uma espera interna não renova heartbeat. Indisponibilidade e prazo de ajuda são resultados persistentes, sem reagendar modelos em repetição de requisição; consulta tardia e ajuda órfã são recusadas. Interrupção de tarefa não libera reserva de escrita incerta. [Detalhes](TEAM_AVAILABILITY.md).

- Painel, MCP e central escutam somente em loopback. Apenas a central de conversação pode ser encaminhada por HTTPS privado. Tailscale não foi autenticado/configurado automaticamente.
- Convites de uso único expiram em dez minutos; três integrantes ativos no máximo. Credenciais humano/executor distintas, armazenadas como SHA-256 na central. Revogação invalida autenticação, tarefas e requisições em espera.
- Credenciais de conexão ficam no perfil local com modo 0600 solicitado; isso não equivale a DPAPI ou garantia de ACL no Windows. Um processo com acesso ao perfil pode lê-las. Nenhuma credencial nativa ChatGPT é copiada ou enviada à central.
- Cada membro só lê seus chats privados e a sala coletiva. Executor vinculado a boot/geração; conclusões antigas são recusadas. Tarefas, consultas e ajuda têm idempotência e limites de fila/ciclo.
- No modo equipe, desenvolvedoras leem e propõem no Studio de referência da central; coordenadora/apoio só leem. Só a interface humana da central aplica, em ModuleScript existente de lugar local não publicado. O integrante não seleciona/aplica e seu Studio próprio não recebe escrita. Gateway antigo bloqueado.
- Proposta vinculada a membro/tarefa/boot/geração/shareId e leitura do hash pela própria desenvolvedora. Troca/reseleção de Studio, reinício, tarefa inválida e revogação impedem uso antigo. Revalidação antes do envio não recolhe comandos já enviados; CAS/journal protegem o recurso nesses casos.
- Nenhuma IA tem ferramenta de aplicar, Luau arbitrário, Open Cloud, inserir/excluir ou publicar. Inventários reais confirmaram seis ferramentas na desenvolvedora e duas de leitura na coordenadora/apoio.
- API humana e MCP de agentes usam segredos separados. Agentes não podem selecionar Studio, habilitar escrita nem aplicar propostas.
- Desenvolvedora sempre consulta a coordenadora automaticamente; sem consulta concluída não pode propor código. A coordenadora não recebe proposta ou consulta recursiva. Limite de quatro trocas por tarefa.
- MCPs brutos, shell e apps externos ficam desativados nos processos Codex gerenciados. Inventário e allowlist são verificados. Isso não prova sandbox universal contra falhas do Windows ou runtime.
- Código de scripts é dado, codificado em literais de bytes dentro de templates internos. Não há ferramenta para executar código arbitrário.
- Escrita revisada só em ModuleScript existente de lugar local não publicado. Published/Team Create ficam somente leitura.
- Comparação da fonte e prazo dentro de cada callback UpdateSourceAsync. Reserva com geração e journal impedem nova escrita gerenciada durante uma operação pendente.
- Timeout/incerteza não causa reenvio ou desbloqueio automático, nem após expirar a reserva.
- Identidades GetDebugId são locais à sessão; não alegar estabilidade entre reinícios ou equivalência entre computadores.
- Discussão automática compartilha contexto técnico produzido pela IA. O histórico completo não é copiado, mas a omissão de todo dado pessoal possível não foi provada para qualquer entrada.
- Banco e snapshots não são criptografados nesta prévia. Instalador de desenvolvimento não assinado. Credenciais, bancos privados e provas locais ficam fora do Git.

Antes de produção: validar três PCs/contas por rede privada, assistente de login/rede, isolamento entre jogos/equipes, armazenamento seguro de credenciais, identidade Roblox persistente, Team Create/Drafts, objetos/pais, dependências, backup integral e recuperação de incidentes. A prova local não demonstra bloqueio universal de edições manuais ou clientes externos. HTTPS válido por si só não comprova rede privada: o administrador precisa configurar corretamente o encaminhamento e o acesso.
# Laboratório Team Create da prévia 0.5

Diagnóstico humano somente leitura com template fixo. Nenhuma nova ferramenta de agente, permissão cloud ou operação de Drafts é liberada. Hashes das fontes, metadados e pendências ficam no SQLite local; fontes do diagnóstico não são persistidas. Relatórios simulados/observados têm rótulos separados e não autorizam escrita. APIs Drafts inacessíveis permanecem desconhecidas. GUIDs experimentais não substituem identidade distribuída: clones, ausência, catálogos parciais e mudança de sessão invalidam equivalências. [Critérios completos](TEAM_CREATE_VALIDATION.md).
