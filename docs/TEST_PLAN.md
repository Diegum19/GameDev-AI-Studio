# Próximas verificações obrigatórias

1. Inventário Studio de teste em leitura: catálogo real, ferramentas e estabilidade de identidade.
2. Proxy MCP: nenhuma ferramenta bruta de escrita paralela ao gateway; negação de operações desconhecidas.
3. Escrita: reserva válida, fencing, base atual, snapshot antes/depois e auditoria. Falhas entre escrita e registro devem bloquear até reconciliar.
4. Team Create: dois Studios, replicação atrasada, alteração manual, renomeação, exclusão de pai, nomes duplicados e UUIDs.
5. Rede: perda de conexão, expiração durante operação, mensagens duplicadas, reconexão e revogação.
6. Memória: decisões carregadas por contexto relevante, sem vazar chat privado entre membros/projetos.
7. Instalação: computador limpo, runtime, login, atualização e preservação de dados; modos servidor/desenvolvedor.

Resultados executados até agora estão em VALIDATION.md. Usar dados de teste e manter escrita real indisponível até satisfazer os critérios de PRODUCT_SPEC.md.
