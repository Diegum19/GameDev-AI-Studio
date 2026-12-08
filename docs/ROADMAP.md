# Roteiro atual — 0.8

## Entregue

- Espaços de jogos separados, dados do aplicativo criptografados em disco, migração com journal durável e lock do sistema. Credenciais do Codex não são copiadas.
- Codex oficial integrado/verificado no instalador e assistente de login/rede; Tailscale privado em foreground somente do hub, com preservação de configurações anteriores. Rede física ainda não validada.
- Editor com busca, rascunhos, referências textuais e revisão adicional de recursos protegidos. Layout de 720 a 1440 px nos temas claro/escuro.

- Backup completo do arquivo salvo de um lugar, cofre privado com integridade e restauração como cópia separada. Sem sobrescrever o original, publicar ou alegar cobertura de DataStores/arquivos externos.
- Restauração revisada de ModuleScript em sua sessão identificada; revisão do histórico impede reaproveitar propostas antigas após A → B → A. Reserva, CAS, journal e incerteza preservados. Prova no Studio real e rede simulada em três processos.

- Equipes dinâmicas com uma, duas ou três desenvolvedoras online; ajuda prioriza colegas ociosas e retorna indisponibilidade explícita sem bloquear no número de pessoas. Fila, presença e resultados de ajuda persistem sem reexecutar turnos.
- Painel do projeto com disponibilidade, tarefas privadas do próprio humano, revisão de propostas e memória; temas e layout adaptável. Login verificado por tarefa aparece na interface automaticamente.

- Pesquisa inicial de 13 bases, revisões/licenças e escolha do Codex App Server oficial.
- Codex real, threads persistentes e retomada após reiniciar.
- Interface pt-BR, temas e três conversas: desenvolvedora privada, coordenadora privada e sala coletiva.
- Consulta automática obrigatória entre IAs, discussão adicional e bloqueio de propostas sem coordenação.
- Banco de memória, tarefas/jobs, reservas com geração, renovação/transferência e snapshots.
- Gateway MCP com capacidades de agente separadas da API humana, sem ferramentas brutas de escrita.
- Catálogo/leitura do Studio, propostas, diff, aplicação revisada em ModuleScript local de teste, comparação no callback nativo e journal.
- Provas reais de versão obsoleta e corrida; bloqueio conservador de timeout/incerteza com testes.
- Instalador NSIS e smoke do executável empacotado.
- Modos central/integrante no mesmo aplicativo, convites, revogação, presença, fila, reconexão e ajuda automática entre desenvolvedoras.
- Prova em três processos separados com quatro papéis de IA reais pelo Codex, sem depender dos PCs dos amigos.
- Referência Roblox na central, leitura das quatro IAs e propostas por desenvolvedora com autoria e leitura vinculada a tarefa/sessão.
- Aplicação humana local na central com reservas/CAS/journal. Prova Studio/Codex reais recusou duas propostas obsoletas após a primeira aplicação. Escrita em vários Studios/Team Create permanece bloqueada.

## Próximas fases

1. Completar experimentos com colaboradores independentes em Team Create, replicação/Drafts e mudanças concorrentes. O laboratório cloud de uma conta, diagnóstico persistente e 12 simulações já existem; não provam sincronização distribuída. Manter cloud somente leitura até comprovar os critérios de docs/TEAM_CREATE_VALIDATION.md.
2. Recuperação definitiva de incidentes, identidade persistente entre sessões, backup externo/experiência multi-place; análise semântica de dependências. A 0.8 acrescentou indícios textuais e revisão adicional de recursos/contratos. Backup do arquivo do lugar e restauração por versão na sessão local já entregues em 0.7.
3. Operações de objetos com alvos/escopo explícitos, pai/filho e snapshots estruturados. Não expor Luau arbitrário às IAs.
4. Validar três computadores físicos/contas individuais por HTTPS privado; assistente de rede e isolamento de jogos/equipes já implementados na 0.8. Comunicação, autenticação e ajuda automática já têm prova local em processos separados.
5. Validar instalação/login novo nos PCs dos amigos e evoluir atualização automática/assinada e recuperação portátil do perfil. Runtime oficial, login guiado e proteção dos dados já implementados na 0.8.

O usuário esclareceu que a coordenação é automática e não depende de clique para consultar. Preservar essa decisão em toda evolução.
