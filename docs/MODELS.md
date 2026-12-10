# Modelos, provedores e esforço — 0.13

Abra **Configuração guiada → Modelos e esforço** ou o botão **Modelo e esforço** na conversa. Escolha o provedor de cada papel, carregue o catálogo, selecione modelo/esforço e salve.

- **Minha desenvolvedora:** seleção local de cada integrante; a ajuda aos colegas usa essa seleção. A tarefa principal conserva a escolha até terminar.
- **Coordenadora compartilhada:** somente a central configura a única coordenadora. Consultas automáticas, sala coletiva e chats privados usam essa seleção, com contextos separados.
- Os esforços aparecem conforme o modelo: baixo, médio, alto, extra alto e outras opções anunciadas. Combinações incompatíveis são recusadas.

| Provedor | Acesso | Implementação |
| --- | --- | --- |
| Codex | Login oficial ChatGPT | App Server, catálogo da conta, modelo/esforço explícitos. Runtime incluído no instalador. |
| Antigravity | Login oficial Google, reutilizado pelo CLI | ACP oficial. Permite escolher os modelos Gemini e demais modelos anunciados à conta. CLI 1.5.26 baixado do Google sob demanda e conferido por SHA-512. |
| Gemini por API | Chave individual do Google AI Studio | Interactions API, funções guardadas e histórico local com store=false. Cotas e cobrança seguem a conta Google. Não reutiliza tokens do Antigravity como chave de API. |

Para usar Gemini com seu login Google, escolha **Antigravity** e um modelo Gemini do catálogo. A opção **Gemini · chave de API** é uma conexão separada e opcional. Em **Conexões Google**, a chave é validada, guardada com proteção do Windows e removida do campo. Não envie chaves pelo chat. Credenciais não acompanham a recuperação portátil. Sem a chave, o caminho API permanece desconectado, sem fallback automático.

Mudanças valem para tarefas/consultas novas. O aplicativo mantém um identificador de conversa estável e históricos por provedor. Ao trocar, transfere somente mensagens de usuário/assistente da mesma conversa; não transfere autenticação, pensamento interno nem histórico de outros chats. Contexto que excede o limite local pede revisão em vez de truncamento silencioso. Uma recuperação portátil preserva o histórico visível, mas reinicia sessões nativas e exige login no destino.

Dados do roteamento e do Gemini são protegidos pela chave do jogo. O Antigravity mantém arquivos nativos em userData do aplicativo, sob a proteção de acesso do usuário Windows, como um runtime externo; seus arquivos internos não são apresentados como banco cifrado do programa. Cada conversa tem processo/perfil nativo separado para evitar memória implícita entre chats. O login fica no cofre oficial do Google/Windows. Configurações globais, MCPs, hooks, plugins, regras e skills pessoais não são copiados. A pasta de trabalho isolada estabelece uma fronteira de repositório própria.

Todos os provedores usam somente o gateway guardado para acessar o projeto. O Gemini recebe apenas funções desse inventário. No Antigravity, arquivos, comandos e acesso web são negados na configuração nativa; o cliente ACP autoriza somente a ferramenta guardada exata, com argumentos válidos, sessão ativa e permissão de uso único. Outras solicitações são recusadas. Ferramentas nativas podem constar no protocolo do runtime, mas não são autorizadas pelo programa. A coordenadora não recebe propostas/escrita; aplicar é operação humana. Orquestradores nativos e esforço Codex ultra ficam fora da seleção para preservar os quatro papéis do aplicativo.

Preferências são isoladas por jogo, têm revisão otimista e entram no portátil. Modelos indisponíveis pedem nova seleção. Não há botão de consulta humana: a desenvolvedora sempre consulta a coordenadora automaticamente, inclusive antes de ajudar ou retomar.

Validação: testes de revisão/persistência, credenciais, privacidade, correlação, troca/retorno entre provedores, tool calls e assinaturas de pensamento Gemini, recusas e ausência de repetição automática. A API Gemini usa HTTP controlado nos testes; **não foi fornecida uma chave real**. Antigravity/Google e Codex passaram em tarefas reais, consulta entre provedores e reabertura. Quatro papéis reais também passaram em HTTP local com dois pedidos de ajuda; PCs/contas independentes continuam pendentes. Electron/DPAPI reais: 16 verificações, catálogos/API simulados explicitamente, 720/1000/1440.

Reprodução: `pnpm test:providers`, `pnpm test:providers:team`, `pnpm test:providers:ui` e `node --test test/providers.test.mjs`. As provas nativas consomem a cota das contas locais e usam somente dados de teste. Evidências privadas: `.local/013-providers-native.json`, `013-team-providers.json`, `013-providers-ui.json`, `013-native-google/proof.json` e `013-native-deny/proof.json`.

Fontes oficiais: [Codex App Server](https://developers.openai.com/codex/app-server/), [Antigravity ACP](https://antigravity.google/docs/ide/extensions/acp/), [permissões](https://antigravity.google/docs/permissions/), [descoberta de configurações](https://antigravity.google/docs/customization-discovery/), [Gemini Interactions](https://aistudio.google.com/api-reference/interactions-api), [funções](https://aistudio.google.com/docs/function-calling) e [esforço Gemini](https://aistudio.google.com/docs/thinking).
