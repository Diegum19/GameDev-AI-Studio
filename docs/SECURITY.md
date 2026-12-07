# Limites e controles atuais

- Prévia somente local; não há serviço aberto na LAN/Tailscale ou internet.
- Tokens locais ficam na memória/armazenamento da sessão de UI. Credenciais Codex/GitHub não entram no banco nem no repositório.
- O renderer não tem Node nem acesso direto ao sistema de arquivos; contextIsolation e sandbox ativos.
- Host/Origin, segredo de API, limites de texto, rotas permitidas e CSP restringem requisições locais.
- O fluxo compartilha apenas o resumo que o humano explicitamente escreve, sem encaminhar seu chat privado completo.
- A checagem de titular de conversas existe no núcleo e tem teste. Não representa autenticação multiusuário remota: a identidade desta versão é `local`.
- MCPs do runtime filho são desativados por overrides somente no processo. Configurações globais não são editadas. O sandbox read-only e a recusa de ferramentas reduzem a superfície da prévia; não devem ser apresentados como prova de isolamento universal do Windows.
- Nenhuma escrita do Studio é oferecida. A proteção futura não poderá depender só de prompts, hashes ou reservas no banco.
- Banco e snapshots não são criptografados nesta prévia. Usar somente dados autorizados no computador local.
- O instalador de desenvolvimento não tem certificado de assinatura. Distribuição final exige rever assinatura, dependências e avisos.

Antes de liberar escrita real: Studio de teste, inventário de ferramentas, negação de operações desconhecidas, gateway obrigatório, IDs estáveis, reservas/verificação de versão no ato, snapshots antes/depois, reconciliação após resultado incerto e testes reais com Team Create. Edições manuais têm limites próprios.
