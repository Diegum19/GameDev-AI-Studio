# Validação — prévia 0.1.0

## Atualização 0.2

As evidências abaixo preservam o histórico inicial. O estado atual tem 23 testes convencionais aprovados, integração real com Studio local, gateway restrito, escrita revisada, diff, comparação dentro do callback nativo e consulta automática obrigatória entre IAs. A consulta manual por resumo foi substituída conforme esclarecimento de Diego. Resultados atuais e limites: [ROBLOX_INTEGRATION.md](ROBLOX_INTEGRATION.md) e [STATUS.md](STATUS.md).

Data: 07/12/2026. Ambiente: Windows 10 19045, Node 24.22.3, pnpm 11.25.0, Codex CLI 0.172.0, Electron 45.6.1 e electron-builder 26.18.0.

## Testes automatizados convencionais

Comando: `node --test test/*.test.mjs`. **6 testes passaram**:

1. API HTTP: segredo de sessão, bloqueio de origem externa, negação de arquivo fora das rotas, decisão persistente, encaminhamento, ausência do texto privado na sala e idempotência. Runtime de IA explicitamente simulado neste teste.
2. Duas execuções concorrentes com conexões SQLite independentes: exatamente uma reserva concedida.
3. Exclusão pai/filho, paralelismo em recursos distintos e separação por projeto.
4. Expiração e geração crescente: titular antigo não grava snapshot.
5. Snapshot, recusa de hash-base obsoleto, persistência e auditoria.
6. Repetição idempotente, privacidade por titular e recuperação de job interrompido.

Uma execução inicial encontrou diferença no formato de retorno (objeto SQLite sem protótipo) na reserva repetida. A API do núcleo foi normalizada e a suíte passou. Esses testes **não** validam concorrência do Roblox/Team Create.

## Codex real

`node scripts/prove-codex.mjs` executou três turnos curtos com o login ChatGPT existente:

- Desenvolvedora perguntou como evitar edições simultâneas.
- Coordenadora orientou reserva temporária atômica e conferência de versão.
- A resposta foi entregue ao thread original da desenvolvedora.
- Um novo processo App Server retomou o mesmo thread.

Executável real, sem chave de API. Não houve ferramentas Roblox nem alteração do jogo.

## Fluxo completo pelo servidor

`node scripts/prove-app.mjs` usa **servidor real e Codex real**, em banco separado de teste. Em 07/12/2026, concluiu com quatro verificações verdadeiras:

- Duas sessões reais responderam ao fluxo iniciado via API HTTP.
- A resposta voltou ao chat particular original.
- O marcador `TESTE_PRIVADO_42`, incluído apenas na mensagem particular, não apareceu na sala coletiva.
- O job concluiu com a mesma correlação.

Antes da aprovação final dessa prova, uma checagem adicional revelou `codex_apps` sendo exposto automaticamente pelo runtime, mesmo com os MCPs configurados desativados. Corrigimos a inicialização para desativar também apps/connectors e bloquear `codex_apps` no processo filho. O aplicativo agora consulta o inventário e interrompe a inicialização se encontrar ferramentas, recursos ou informações de servidor MCP expostos. O fluxo completo acima passou após a correção. Não editamos o config global do usuário.

## Desktop e empacotamento

- Electron abriu o aplicativo no Windows e capturou a interface inicial, inspecionada visualmente em `.local/preview.png`.
- Modo de smoke confirmou SQLite e login ChatGPT tanto no desktop de desenvolvimento quanto no executável empacotado. O teste empacotado usou diretório separado e janela oculta.
- NSIS x64 gerado em `dist/GameDev AI Studio Setup 0.1.0.exe`. A reconstrução final inclui os avisos completos do runtime: LICENSE.electron.txt (1.096 bytes) e LICENSES.chromium.html (5.705.935 bytes).
- Não foi feita instalação sobre o Windows do usuário. O instalador de desenvolvimento não é assinado.

## Limites desta evidência

Nenhum Studio conectado, teste remoto entre computadores, escrita real, restauração de jogo, proteção universal do Windows, teste de penetração ou carga de produção. Não declarar essas capacidades prontas.
