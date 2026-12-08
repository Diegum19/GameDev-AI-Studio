# 003 — Arquivo completo em cópia separada e restauração auditada

Estado: adotado na prévia 0.7.

O backup do lugar recebe um arquivo nativo salvo pelo Studio, guarda todos os bytes e restaura em outro arquivo. Não implementar um serializador parcial de instâncias e chamá-lo de backup integral. A seleção do arquivo é humana: o MCP save_place pode salvar na nuvem conforme a sessão atual e não fornece um exportador local condicionado à identidade/arquivo esperado. O produto não usa salvamento cloud como etapa automática do backup. O harness nativo só salva a fixture local descartável com manifesto e marcadores próprios.

O cofre privado exige identidade, limite de tamanho, arquivo exclusivo, sincronização e hash, mantendo registros incompletos bloqueados depois de falhar/reiniciar. O humano local da central conserva acesso ao cofre mesmo se a conexão/serviço de equipe estiver indisponível; integrantes e modelos não recebem essa capacidade.

Snapshots de scripts continuam vinculados a Studio/DataModel/script, com nova revisão e CAS ao restaurar. Uma mudança gerenciada avança o histórico, mesmo que retorne ao mesmo texto; propostas preparadas antes desse avanço ficam obsoletas. Não inferir identidade por nome/caminho para outro DataModel. Restauração integral é uma cópia separada, não uma substituição automática do jogo aberto. A aplicação por versão não desbloqueia journal incerto nem libera escrita Team Create.

Consequências: proteção contra perda por alteração gerenciada indevida e recuperação local verificável, com limites explícitos para mudanças não salvas, DataStores, outros lugares, assets externos, dano ao próprio disco e identidade entre sessões. Essas lacunas permanecem no roteiro, sem simulações apresentadas como validação nativa.
