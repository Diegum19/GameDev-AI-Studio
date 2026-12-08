# Estado para uso da equipe

A prévia 0.13 inclui o núcleo de colaboração, coordenação automática obrigatória, chats privados, memória, reservas, edição local protegida e recuperação portátil. Diego assumiu distribuição/publicação, estabilidade em uso prolongado e teste com os amigos. A assinatura do instalador está adiada por falta de certificado.

| Frente | Entregue / validado | Limite ou validação restante |
| --- | --- | --- |
| Equipe | Uma coordenadora, 1/2/3 desenvolvedoras, ajuda, FIFO, correlação, privacidade e persistência; processos locais e papéis Codex reais | PCs/contas/rede independentes com os amigos. |
| Modelos e provedores | Codex, Antigravity/Google, Gemini por API; escolhas por jogo/PC, papéis separados, consulta entre provedores e histórico isolado | Gemini pelo Antigravity validado com login real. API direta aguarda chave real; catálogos/esforços/cotas dependem da conta. Delegação nativa automática não é habilitada. |
| Team Create | Diagnóstico real somente leitura e cenários simulados rotulados | Validar Drafts/commit/replicação e convergência com colaboradores independentes antes de liberar escrita publicada. |
| Edição | Três classes de scripts; 39 classes de objetos, referências, interfaces, movimentação, restauração de propriedades, análise de impacto e grafo AST | Lista de classes/propriedades permanece explícita. Não há exclusão destrutiva nem prova semântica universal de código dinâmico. |
| Operação incerta | Comprovantes nativos; barreira rastreada e revisão humana do estado observado sem reenvio | Legado sem rastreamento e VM diferente conservam bloqueio; leitura/timeout não provam término. |
| Recuperação | Cofres cifrados, pacote com senha e chave nova; DataStores padrão/todos os escopos, ordered informados, assets conhecidos, pasta selecionada, arquivo publicado salvo | Laboratório autenticado sem DataStores preenchidos; valores/versões/falhas com dados controlados. Conferir um jogo preenchido e outro PC/usuário real. Captura não é atômica; não restaura jogadores automaticamente em produção. |
| Assets | Inventário real e download oficial autenticado pelo MCP, hash, cofre e recuperação | Não promete todos os arquivos externos/privados ou dependências internas de pacotes. Chave API alternativa não foi fornecida para teste real. |
| Distribuição | Instalador local e atualização manual preservando perfil | Diego publicará/distribuirá. Atualização automática conserva exigência de assinatura válida; sem certificado, continua bloqueada. |
| Estabilidade | Testes automatizados, Studio oficial e interface Electron | Uso prolongado com pessoas, contas e computadores independentes será feito por Diego. |

O instalador não significa que as validações externas passaram. A liberação de escrita Team Create depende de nova validação explícita e revisão do protocolo; não acontece automaticamente por marcar um teste como concluído.

[Recuperação e edição 0.11](RECOVERY_ADVANCED_011.md) · [Estado e evidências](STATUS.md) · [Validação Team Create](TEAM_CREATE_VALIDATION.md).
