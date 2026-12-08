# O que falta para ficar pronto

A prévia 0.10 é utilizável para testes locais protegidos. O núcleo executa Codex com coordenação obrigatória, equipe dinâmica, ajuda, chats privados, memória, reservas, revisão, edição de scripts/objetos e recuperação portátil. O instalador não significa que todos os critérios do produto completo passaram.

| Frente | Evidência atual | Falta para concluir |
| --- | --- | --- |
| Computadores dos amigos | HTTP e três processos locais, reinício, correlação, idempotência, privacidade e 1/2/3 desenvolvedoras; quatro papéis Codex reais pelo login local | Login e operação em PCs/contas independentes pela rede privada; desconexão física e usabilidade com os amigos. Diego realizará esse teste. |
| Team Create | Laboratório publicado somente leitura, fonte do editor/Source, identidade e cenários simulados rotulados | Drafts/commit/replicação, conflitos e convergência com colaboradores independentes. Escrita publicada continua bloqueada. |
| Edição e proteção | Três tipos de scripts, árvore de objetos e propriedades tipadas; CAS, snapshots e revisão humana. Identidade sobreviveu ao arquivo binário e reabertura. AST Luau oficial. Reconciliação nativa de código e árvore concluídos sem reenvio | Classes/propriedades fora da lista, exclusão, dependências dinâmicas e operações sem comprovante de término não são liberadas. Análise estática não equivale a semântica completa. |
| Recuperação | Pacote com senha, chave nova no destino, dados/histórico/rascunhos/backup integral/anexos e tokens da central renovados. DPAPI real em duas raízes do mesmo usuário, protetores Windows distintos simulados | Exercitar outro usuário/PC Windows real. Exportação Open Cloud do escopo testada com respostas controladas; falta credencial real. Não restaura jogadores em produção nem cobre automaticamente todos os assets/DataStores. |
| Distribuição | Release 0.9 privada publicada e hash conferido; build 0.10 e atualização manual preservando perfil | Certificado/serviço de assinatura ainda não fornecido. Pipeline assinado e atualizador privado preparados, com instalação automática bloqueada sem Authenticode válido. |
| Estabilidade e uso | Regressão automatizada, Electron em 720/1000/1440 e temas, fixtures Studio reais e carga com reinício | Uso prolongado por pessoas reais, máquinas/rede independentes e auditoria externa. Minutos de carga local não equivalem a dias de operação. |

Não há base para percentual ou prazo confiável. O que depende dos amigos ou de certificado permanece explícito; simulações e ausência de erro não comprovam uma integração externa.

[Editor e limites](ADVANCED_EDITING.md) · [Recuperação portátil](PORTABLE_RECOVERY.md) · [Procedimento Team Create](TEAM_CREATE_VALIDATION.md) · [Estado e evidências](STATUS.md).
