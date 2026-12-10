# GameDev AI Studio

Aplicativo Windows para desenvolver jogos com três IAs desenvolvedoras e uma única coordenadora compartilhada. Interface em português, Codex/ChatGPT, Antigravity/Google, Gemini por API e proteção das alterações no Roblox Studio.

## Prévia 0.18

Fotos e prints no chat: use **＋ Imagens**, arraste um arquivo ou cole com **Ctrl+V**. Há prévia, remoção e ampliação; até quatro imagens por mensagem. PNG, JPG e WebP são reduzidos e convertidos em PNG sem metadados. Imagens privadas não são anexadas às consultas coletivas; referências compartilhadas na sala da equipe ficam acessíveis aos integrantes. A troca de provedor preserva as referências desta mesma conversa. É preciso atualizar a central e os computadores participantes para usar imagens. [Funcionamento e validação](docs/CHAT_IMAGES_018.md).

O instalador inclui e confere também `codex-code-mode-host.exe`, necessário às ferramentas do Codex. Sua ausência na 0.17 foi identificada e corrigida; conversar entre IAs não requer Roblox Studio aberto.

- Escolha de provedor, modelo e esforço por papel: Codex, Antigravity com login oficial Google ou Gemini por API. Desenvolvedora local e coordenadora única configurada na central; consulta automática também entre provedores. [Conexões e limites](docs/MODELS.md).
- Interface desktop com navegação clara, guia rápido, temas claro/escuro e áreas separadas de conexão, código, objetos, Terrain, revisões e testes.
- Consulta automática à coordenadora antes de cada tarefa, ajuda e retomada. Sala da equipe, chats privados separados, memória compartilhada com revisões e reservas temporárias com fila.
- Terrain pelas IAs com caixas, elipsoides, alturas interpoladas, pintura e água; regiões protegidas por comparação dos voxels/paleta, versões e comprovante persistente. Drafts têm conferência automática e retomada com nova consulta, sem repetir escritas. [Guia e limites](docs/TERRAIN_DRAFTS_017.md).
- Leitura, criação e edição revisada de Script, LocalScript e ModuleScript; modelos, peças e outras classes permitidas por planos tipados. Scripts novos de servidor/cliente começam desativados. Com construção autorizada por Studio, a coordenadora revisa cada alteração e o executor central aplica automaticamente; humanos acompanham e testam com Play.
- Identidade persistida no arquivo, associação humana entre sessões, histórico/restauração por nova proposta, proteção de recursos, AST Luau com grafo/ciclos, movimentação e restauração de propriedades; comprovante nativo e recuperação humana com barreira de término, sem reenviar.
- Jogos isolados, dados cifrados com chave protegida pelo Windows, pacote portátil com senha, backups integrais do arquivo salvo e anexos externos. Captura autenticada de DataStores pelo Studio, inventário/download automático de assets e pastas externas com relatório de cobertura.
- Instalador com Codex 0.172.0 e analisador Luau 0.749 oficiais verificados. Atualização automática preparada com assinatura obrigatória; assinatura comercial ainda indisponível, portanto instalação automática bloqueada.

Publicado/Team Create permite construção pelo Studio central autorizado; scripts abertos usam comparação editor/Source, mesclagem de três vias e reserva mantida enquanto Draft aguarda commit no Studio. Publicar versão para os jogadores é separado. [Como usar e limites](docs/CONSTRUCTION_014.md). Validação com contas e computadores independentes será feita com os amigos; processos locais não substituem esse teste. As validações independentes continuam pendentes. [Critérios restantes](docs/READINESS.md).

A versão 0.15 amplia o catálogo para 349 classes públicas, mescla alterações independentes, recupera comprovantes assinados persistentes, restaura valores de DataStore por versão e acompanha pastas externas. [Procedimento, provas e limites de plataforma](docs/COMPLETION_015.md).

GitHub e jogos web: conexão com token protegido, repositórios privados, branch de trabalho, consulta/revisão automática das IAs, commits sem force-push, base HTML5, prévia isolada e ZIP para revisão antes do envio ao CrazyGames. [Passo a passo e limites](docs/GITHUB_CRAZYGAMES_016.md). A conexão REST com token real ainda depende da configuração da conta no aplicativo; testes controlados não a substituem.

## Instalar e começar

Baixe o instalador Windows x64 e confira SHA256SUMS.txt na [Release privada](https://github.com/Diegum19/GameDev-AI-Studio/releases). Cada amigo precisa ter acesso ao repositório privado. A versão 0.9 já está publicada; os instaladores novos têm suas próprias versões e notas. Atualização manual preserva o perfil.

1. Abra **Configuração guiada** para conectar sua IA e conferir Studio/rede. Em **Modelos e esforço**, escolha os provedores; Gemini pelo Antigravity reutiliza o login Google. A API Gemini é opcional e exige sua chave protegida.
2. Em **Seus jogos**, crie ou abra o espaço do jogo. Cada espaço tem conversas, equipe, cofres e chave próprios.
3. Abra **Roblox e alterações → Conexão e reservas**, selecione o Studio correto e autorize o projeto. Comece com um lugar descartável para conferir o fluxo.
4. Envie uma tarefa em **Minha desenvolvedora**. Ela consulta a coordenadora automaticamente; acompanhe a discussão em **Sala da equipe**.
5. Habilite **Permitir construção neste Studio** para execução com revisão automática da coordenadora. Em **Revisões** e **Objetos**, acompanhe autoria, motivo e diferenças; sem construção habilitada, aprove cada proposta pela interface.

A coordenadora da equipe é única. Seu chat privado com ela é outra conversa com a mesma IA. A coordenadora consulta o Studio e mantém decisões; não possui ferramenta de propor ou aplicar código.

Um PC cria a central em **Equipe e conexão**. Os outros entram pelo endereço HTTPS privado e convite individual. Cada integrante usa seu próprio login; mantenha o aplicativo e a central abertos. Não é necessário ter as três desenvolvedoras trabalhando ao mesmo tempo.

Dados do desktop ficam em %APPDATA%/gamedev-ai-studio/data. Atualizações preservam essa pasta. Em **Seus jogos**, exporte um pacote com senha antes de trocar de PC. Em **Backups e versões**, guarde arquivos salvos .rbxl/.rbxlx e anexos. Nenhuma recuperação substitui silenciosamente o original.

[Novidades e limites da 0.11](docs/RECOVERY_ADVANCED_011.md) · [Editor e proteções](docs/ADVANCED_EDITING.md) · [Recuperação portátil](docs/PORTABLE_RECOVERY.md) · [Equipe](docs/COORDINATION.md) · [Configuração e segurança](docs/SETUP_SECURITY.md).

## Desenvolvimento

Node >=24.13, pnpm e Codex. Dependências fixadas no lockfile.

- pnpm install
- pnpm desktop
- pnpm test
- pnpm test:providers
- pnpm test:providers:team
- pnpm test:providers:ui
- pnpm test:codex
- node scripts/prove-app.mjs
- pnpm test:roblox ID-DO-STUDIO-DE-TESTE
- pnpm test:team
- pnpm test:team:codex
- pnpm test:team:ui
- pnpm test:team:availability:ui
- pnpm test:team:codex --workers=1
- pnpm test:team:codex --workers=2
- pnpm test:team:roblox
- pnpm test:team:roblox:codex --studio=ID-DO-STUDIO-DE-TESTE
- pnpm test:teamcreate
- pnpm test:recovery
- pnpm test:recovery:ui
- pnpm test:recovery:studio --manifest=CAMINHO-DO-MANIFESTO-DA-FIXTURE
- pnpm test:teamcreate:read --studio=ID [--script=ID]
- node scripts/prove-team-roblox.mjs --real --readonly-cloud --studio=ID-DO-LABORATORIO
- node scripts/prove-roblox-agent.mjs ID-DO-STUDIO-DE-TESTE
- pnpm dist:win

Provas de IA usam turnos reais da assinatura. test:team simula respostas de IA, mas usa HTTP e três processos reais; test:team:codex usa modelos reais e o login local nos três executores, sem simular as contas dos amigos. test:team:ui abre Electron oculto com dados/respostas de teste. Relatórios ficam em .local. A prova de escrita exige a fixture isolada ServerScriptService.GameDevGatewayTest; altera somente esse ModuleScript e restaura sua fonte por nova operação auditada. Não executar em jogo real.

[Requisitos](PRODUCT_SPEC.md) · [Pesquisa das bases](docs/REUSE_AUDIT.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Integração Roblox](docs/ROBLOX_INTEGRATION.md) · [Estado](docs/STATUS.md) · [Roteiro](docs/ROADMAP.md) · [Segurança](docs/SECURITY.md)

O repositório do aplicativo é privado. GitHub/Rojo não serão requisitos para os jogos. Licenças e créditos: THIRD_PARTY_NOTICES.md.

test:team:roblox simula IA/Studio, com HTTP e três processos reais. A variante :codex exige GameDevTeamGatewayTest com marcador de fixture em Studio local não publicado: usa quatro papéis Codex reais, representa a revisão humana pelo harness e restaura o módulo por operação auditada. Não cria a fixture automaticamente nem deve ser usada em jogo real. Fixtures permanecem apenas no laboratório local descartável para inspeção.
