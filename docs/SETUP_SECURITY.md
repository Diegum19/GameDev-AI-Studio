# Jogos, instalação e dados — 0.8

Abra o instalador 0.8 e depois **Começar e conectar**. O Codex oficial acompanha o aplicativo. Se a conta ainda não estiver conectada, o programa inicia `codex login --device-auth` e mostra o código temporário. O usuário conclui o login na página oficial; senhas/tokens nativos não passam pelo painel nem são enviados à central. Uma conta já conectada é preservada.

## Jogos separados

Clique no cartão **Projeto atual** para criar/abrir outro espaço. O jogo anterior precisa estar ocioso: tarefas, aplicações e requisições em andamento impedem a troca. O serviço anterior, seus MCPs e equipe são encerrados antes de abrir o próximo. Tokens mudam e a referência Studio/permissão de escrita não é retomada automaticamente. Conversas, versões, reservas, sessões, equipe e backups são próprios de cada jogo. Resultado incerto continua bloqueado ao voltar.

O perfil anterior continua no diretório original; novos jogos usam subdiretórios UUID. O índice de jogos é criptografado. A associação explícita a um lugar publicado fica persistida: selecionar outro lugar no mesmo espaço é recusado. Identidades de scripts locais continuam sendo da sessão; caminhos não comprovam equivalência entre sessões/PCs.

## Proteção em disco e migração

Cada jogo usa uma chave aleatória AES-256-GCM protegida pelo safeStorage/DPAPI do Windows. Credenciais do aplicativo, resultados dos executores, sessões auxiliares e backups são autenticados pelo conteúdo e caminho. A autenticação do Codex continua no armazenamento nativo do Codex.

SQLite funciona em memória no desktop. Um journal de lotes comprimidos e autenticados preserva comandos/argumentos, sequência e encadeamento. O lote é confirmado por fsync antes de devolver sucesso ao chamador. Isso inclui o journal de despacho anterior ao CAS Roblox. Rollback não persiste; falha de armazenamento bloqueia o backend. Um lote completo corrompido impede abrir; cauda parcial não confirmada é descartada. Checkpoint atômico preserva rowids, índices e sequências. Um SQLite auxiliar sem dados privados mantém lock exclusivo do processo no sistema operacional, liberado automaticamente após queda.

Na migração, o SQLite legado é copiado com schema, rowids, dados, índices e sequências, conferido quanto às referências e registrado no formato protegido. Os exemplares antigos, inclusive WAL/SHM, também são criptografados, sem excluir o único exemplar. A versão antiga do programa não deve abrir o perfil migrado. O início falha com os dados preservados se chave/integridade estiver indisponível; nenhuma chave nova substitui silenciosamente uma chave existente.

DPAPI protege contra outros usuários do Windows, não contra programas que já executam como o mesmo usuário. Dados descriptografados existem na memória enquanto usados. O histórico nativo do Codex segue as configurações dele. Chaves DPAPI dependem do usuário/ambiente Windows: copiar o perfil para outro usuário não é recuperação portátil. Use também o download do arquivo completo do lugar e guarde uma cópia externa. A cópia exportada .rbxl/.rbxlx volta a ser um arquivo normal, sem criptografia do cofre.

`pnpm start` é um servidor de desenvolvimento, sem gerenciamento desktop/DPAPI por padrão. Não apresentar esse modo como perfil protegido do instalador.

## Rede privada guiada

1. Cada PC instala o aplicativo e usa sua própria conta ChatGPT.
2. No assistente, instale/entre no Tailscale pelo fluxo oficial e mantenha os PCs na mesma rede, com acesso limitado aos colaboradores.
3. Crie a equipe no espaço do jogo da central. Clique em **Compartilhar central nesta rede**.
4. O programa confere que não há encaminhamento anterior. Se houver, preserva-o e recusa a alteração. Caso contrário, inicia Serve em foreground, HTTPS 8443, apontando somente ao hub loopback. Não usa Funnel nem encaminha painel/MCP.
5. A verificação confere HTTPS e o UUID da central deste jogo. Isso é verificação **neste PC**. Login, habilitação de certificados e acesso no PC do amigo ainda precisam do teste real.
6. Gere um convite individual em Equipe e conexão. O amigo informa a origem HTTPS e o convite. Fechar o aplicativo ou trocar de jogo encerra o processo de compartilhamento gerenciado.

Não houve login Tailscale nem mudança de encaminhamento real nos testes automatizados desta etapa; comandos de rede foram simulados explicitamente. Configurações de conta/HTTPS são concluídas pelo próprio usuário nos fluxos oficiais. [Referência Serve](https://tailscale.com/docs/reference/tailscale-cli/serve).

## Editor e revisão adicional

Rascunhos têm versão própria para impedir dois editores de se sobrescreverem. Recuperar um rascunho cuja base mudou informa a divergência; não troca a fonte do Studio. Uma proposta continua dependendo da releitura, diff e aprovação humana.

O humano pode proteger um recurso e registrar símbolos de contrato. A aplicação exige confirmação adicional vinculada à proposta, conteúdo e revisão atual das regras. Mudança de proteção durante a releitura invalida a confirmação. O caminho também é conferido antes e dentro do CAS nativo. Proteções usam identidade da sessão ou caminho exato; renomeação entre sessões não tem remapeamento comprovado. Uma regra antiga por caminho pode exigir revisão conservadora ao reabrir.

A análise busca ocorrências textuais do nome em até 50 fontes/1 MiB, informa leituras parciais e não executa scripts. Comentários, homônimos, aliases, require dinâmico e dependências externas limitam o resultado. Não é garantia de contrato semântico. Escrita continua limitada a ModuleScript local existente; objetos, criação/exclusão e escrita publicada/Team Create não foram liberados.

## Reprodução

- `pnpm test`: inclui invariantes anteriores e testes de isolamento, GCM, migração, lock concorrente, checkpoint, corrupção, falha de gravação e queda de processo real.
- `pnpm test:setup:ui`: Electron e DPAPI reais, com IA/Studio/rede simulados explicitamente; troca de jogos, rascunho criptografado, revisão dupla e 720/1000/1440 px.
- `node scripts/prove-app.mjs --encrypted`: Codex e coordenação reais, perfil separado, sem escrita de jogo.
- `node scripts/prove-recovery.mjs --encrypted`: três processos e proxy com atraso/perda de resposta; IA e Studio simulados por padrão.
- `pnpm dist:win`: baixa pacote oficial fixado, confere SHA-512 e monta o instalador. Só o executável Codex e seus avisos são incluídos; manifesto traz SHA-256. O aplicativo confere esse hash ao abrir.

Fontes: [Electron safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage), [Codex oficial](https://github.com/openai/codex), [autenticação Gemini CLI](https://geminicli.com/docs/get-started/authentication/), [Claude Code em produtos](https://code.claude.com/docs/en/legal-and-compliance), [Antigravity CLI](https://antigravity.google/docs/cli/headless/). Gemini/Claude/Antigravity são possibilidades de adaptadores futuros, com autenticação e condições próprias; não estão implementados nesta versão.
