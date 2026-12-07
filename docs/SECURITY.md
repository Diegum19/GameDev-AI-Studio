# Controles e limites — 0.2

- Serviço somente em loopback, sem porta pública/LAN/Tailscale nesta prévia.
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

Antes de produção: validar identidade persistente, Team Create/Drafts e replicação, objetos/pais, dependências, recursos protegidos, backup integral, recuperação de incidentes e autenticação multiusuário. A prova local não demonstra bloqueio universal de edições manuais ou clientes externos.
