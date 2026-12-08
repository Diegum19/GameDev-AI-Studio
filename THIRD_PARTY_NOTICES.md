# Componentes e referências

## Runtime utilizado

- **OpenAI Codex 0.172.0** — executável oficial não modificado incluído desde a 0.8, utilizado por processo e protocolo App Server. Pacote npm @openai/codex@0.172.0-win32-x64 conferido por SHA-512; somente vendor/x86_64-pc-windows-msvc/bin/codex.exe e avisos Apache/NOTICE são redistribuídos. Voz e suas bibliotecas opcionais não são incluídas. Não copiamos tokens. Origem: https://github.com/openai/codex. Texto Apache-2.0 e NOTICE da revisão fonte inspecionada estão em licenses/. O commit remoto da auditoria não é apresentado como revisão exata do binário; a distribuição fixa a versão e a integridade do pacote oficial.
- **Electron 45.6.1** — runtime distribuído no aplicativo. Electron é MIT; Chromium, Node e componentes possuem avisos próprios incluídos na distribuição do runtime (LICENSE.electron.txt e LICENSES.chromium.html).
- **electron-builder 26.18.0** — ferramenta de build, MIT, não parte da lógica de produto. Dependências de build fixadas no lockfile.
- **Node SQLite** — implementação integrada ao runtime Node, sem módulo SQLite nativo de terceiros adicionado pelo aplicativo. Avisos são os do runtime.
- **jsdiff / diff 9.0.0** — comparação de linhas entre snapshots, BSD-3-Clause. Origem: https://github.com/kpdecker/jsdiff. Aviso completo em licenses/jsdiff-BSD-3-Clause.txt.

## Fontes analisadas, sem incorporação de código

T3 Code, Switch, Concord, CodexMonitor, Agent Room, OpenAgents, RelayBrain, Multiagents, Flock Code, Coordinaut, Cezar e MultiCodex. Revisões, termos observados e arquivos consultados: docs/research/sources.json e docs/REUSE_AUDIT.md. A análise não concede permissão para copiar projetos sem licença estabelecida. Qualquer incorporação futura deverá registrar arquivos, modificações e avisos específicos.

O código original do GameDev AI Studio permanece privado, sem licença pública definida pelo responsável.


## Luau AST 0.749

Analisador oficial não modificado, distribuído sob MIT. Origem: https://github.com/luau-lang/luau/releases/tag/0.749. Licença: licenses/Luau-MIT.txt. Somente luau-ast.exe é incluído; o aplicativo o usa para analisar stdin, sem executar scripts. SHA-256 do pacote Windows: 69801e99955eb93a9cb01c74d6deb6ab289f80d61fe53a46c2d09abb75a17327.

## electron-updater 6.8.11

Componente oficial do projeto electron-builder, MIT. Origem: https://github.com/electron-userland/electron-builder. Licença completa em licenses/electron-updater-MIT.txt. Dependências e integridade fixadas em pnpm-lock.yaml. A atualização usa o acesso individual protegido ao repositório privado e exige Authenticode válido do mesmo publicador.
