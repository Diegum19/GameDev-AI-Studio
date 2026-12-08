# Equipe — prévia 0.4

Na 0.4, a central também compartilha uma referência Roblox: quatro IAs leem, três desenvolvedoras propõem e só o humano da central aplica em ModuleScript local de teste. Não há escrita no Studio do integrante. [Fluxo, proteção e evidências atuais](TEAM_ROBLOX.md). As evidências da tabela abaixo registram a fase de comunicação 0.3.

## Fluxo disponível

Um computador mantém a central e sua desenvolvedora; os outros dois executam uma desenvolvedora cada. A coordenadora é única e fica na central. Todos usam o mesmo instalador, escolhendo **Criar nossa equipe** ou **Entrar na equipe** em Equipe e conexão. Cada PC precisa do Codex instalado e autenticado na própria conta ChatGPT. Tokens nativos não são copiados ou enviados pela rede.

O humano manda uma tarefa no seu chat privado. Sua IA formula uma pergunta técnica; o aplicativo consulta a coordenadora obrigatoriamente; a IA recebe a orientação e continua. Ela pode discutir mais ou pedir ajuda a uma colega online. A colega também consulta a coordenadora; sua resposta chega à solicitante automaticamente. A conclusão aparece no chat de origem. Os humanos acompanham as trocas técnicas na sala coletiva e podem conversar com a coordenadora num chat privado separado.

Há quatro papéis de IA, com sessões auxiliares isoladas para ajudar enquanto as tarefas principais estão ocupadas. Os atendimentos não leem chats privados das colegas e não criam novos integrantes. Máximo por tarefa: quatro consultas e dois pedidos de ajuda, sem repasse recursivo do apoio. Ociosidade usa long polling convencional, sem turnos de IA.

## Conexão privada futura

O serviço de equipe escuta em `http://127.0.0.1:18790`. O painel humano e os MCPs usam outras portas locais e nunca devem ser encaminhados. Para outros PCs, o cliente aceita somente HTTPS com certificado válido. Um endereço configurado não equivale a rede validada.

A opção prevista é Tailscale Serve, que encaminha serviço local apenas para a tailnet, sujeito às regras de acesso. Exige login e certificados HTTPS habilitados. Conferir a configuração existente antes de alterar serviços. Referências consultadas em 07/12/2026: [Serve](https://tailscale.com/docs/features/tailscale-serve) e [comando serve](https://tailscale.com/docs/reference/tailscale-cli/serve).

Quando a equipe estiver disponível:

1. Autenticar os três PCs na rede privada autorizada, com acesso limitado aos integrantes.
2. Criar a equipe na central. Conferir serviços Serve existentes e escolher porta HTTPS livre. Exemplo sem conflito: `tailscale serve --bg --https=443 http://127.0.0.1:18790`. A autorização HTTPS pode exigir etapa humana no Tailscale. Não usar Funnel nem encaminhar painel/MCP.
3. Salvar no aplicativo a origem HTTPS exata informada pelo Serve. Testar `/team/v1/health` de outro PC, sem expor credenciais. O serviço valida Host/Origin e aceita somente a origem local ou a HTTPS configurada.
4. Gerar um convite por amigo. Expira em dez minutos e aceita um único uso. Cada PC informa nome, endereço e convite. Limite de três integrantes ativos; a central pode revogar acesso e convidar substituto.
5. Verificar Codex em cada PC. Testar consulta automática, ajuda nos dois sentidos, privacidade, reconexão e revogação. Conferir que só a central é acessível e que escrita Roblox continua recusada.

O Tailscale deste PC está sem login (`NeedsLogin`). Não alteramos sua configuração. A validação física está pendente; não é necessária para reproduzir as provas locais.

## Persistência e recuperação

Dados em `userData/data/team`: conexão e credenciais do integrante, histórico SQLite da central, threads e resultados locais do executor. Convites e credenciais remotas são guardados na central apenas como hashes. Arquivos locais solicitam modo 0600, mas ainda não usam DPAPI/criptografia ou gestão de ACL do Windows. Preservar o perfil nas atualizações; não copiá-lo para outro humano.

Cada executor tem boot aleatório e geração. Novo boot recusa a sessão antiga e interrompe trabalho antigo; se o PC desaparece abruptamente, a presença expira após 45 segundos. A mesma execução retoma comunicação com backoff sem repetir o modelo. Reinício da central interrompe tarefas em execução e mantém as ainda na fila. Operações de IA interrompidas não são repetidas automaticamente: conferir o histórico antes de reenviar. Confirmações convencionais do resultado podem ser repetidas sem duplicar mensagens.

## Evidências de 07/12/2026

| Prova | Execução | Resultado |
|---|---|---|
| Testes convencionais | 35 testes, modelos/Studio simulados quando aplicável | Passaram: login ChatGPT, escopos, privacidade, idempotência, reinício, revogação pendente, ajuda cruzada e bloqueio Roblox |
| `pnpm test:team` | HTTP real, três processos no mesmo PC, respostas de IA simuladas | Passou |
| `pnpm test:team:codex` | HTTP real, três processos, três desenvolvedoras e uma coordenadora Codex real | Passou: duas ajudas concluídas e retorno privado correto |
| `pnpm test:team:ui` | Electron real oculto, dados/respostas simulados | Passou: criação, convite, integrantes, quatro cartões e chat automático |
| Executável empacotado 0.3.0 | Login ChatGPT real, criação e reinício da central sem turno de modelo | Passou: mesma identidade, SQLite, três ferramentas permitidas e escrita bloqueada |
| Três PCs/contas/Tailscale | Amigos indisponíveis; Tailscale sem login | Não executada |

A prova Codex usou apenas a conta local autorizada de Diego, em threads/processos separados. Não demonstra três assinaturas independentes nem ausência de limites do plano. Scripts não recebem credenciais por argumentos de processo: usam IPC, perfis isolados e relatórios sem segredos em `.local`.

A fase 0.3 validou conversa/planejamento; a 0.4 acrescenta análise/proposta na referência central e aplicação humana local de teste. Continuam pendentes escrita distribuída, identidade persistente, replicação Team Create, gameplay e isolamento completo de vários jogos/equipes. O contexto compartilhado é escolhido por IA; controle de acesso não equivale a filtro determinístico de dados pessoais.
