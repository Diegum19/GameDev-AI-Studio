# 001 — Runtime Codex oficial com camada de colaboração própria

Data: 07/12/2026. Estado: adotado para a fundação; revisão permitida com evidência.

## Escolha

Usar **Codex App Server oficial como base principal de execução**. Reutilizar o binário instalado e o seu login nativo, sem copiar credenciais. Construir servidor local em Node e interface Electron com uma camada pequena de colaboração. SQLite nativo guarda estado convencional. Não desenvolver outro motor de IA.

## Motivo

O risco principal é garantir duas sessões persistentes com mensagens correlacionadas e depois interpor a escrita no Studio. Essa prova funcionou diretamente com o runtime instalado. Os cockpits completos avaliados acrescentam dependências e abstrações que não resolvem as regras de objetos Roblox.

T3 Code é o candidato mais completo para interface/runtime entre os aplicativos avaliados. Sua revisão auditada exige Node 26.14, pnpm 12.26 e tem forte acoplamento entre Effect, contratos, provider-core e adaptadores. A importação parcial de fontes foi necessária por caminhos longos no Windows. Isso não prova que o aplicativo distribuído falhe no Windows, nem invalida o projeto; aumenta o custo do fork nesta etapa.

CodexMonitor exige Rust e toolchain Windows; Agent Room acrescenta federação e criptografia; Switch tem licença com restrição de venda de derivados e os problemas relatados pelo usuário. Concord é excelente referência de memória, porém seus avisos de sobreposição são consultivos. Ver docs/REUSE_AUDIT.md para revisões e demais candidatos.

## Consequências

- Reutilizamos a parte complexa do harness, autenticação e sessões. Nosso código trata o produto específico.
- Nenhum cockpit inteiro foi incorporado. Uma incorporação futura requer revisão da licença e avisos por arquivo.
- A prévia ainda depende do Codex instalado. Empacotar ou baixar um runtime oficial verificado faz parte da instalação final.
- O aplicativo inicial é local, com duas sessões e sem escrita no Studio. Não é a arquitetura remota final.
- Manter testes de compatibilidade com o executável instalado; o protocolo tem partes experimentais.

## Evidência

Codex 0.172.0 autenticado via ChatGPT: desenvolvedora → coordenadora → desenvolvedora no thread de origem; retomada do thread após reiniciar o processo. Ver docs/VALIDATION.md.

## Atualização 0.8

O instalador agora inclui o executável oficial Codex 0.172.0 do pacote npm verificado por SHA-512, com SHA-256 conferido ao abrir. Sem modificar o executável, copiar autenticação ou incluir recursos opcionais de voz. A seleção continua sendo Codex App Server; outros provedores não foram implementados.
