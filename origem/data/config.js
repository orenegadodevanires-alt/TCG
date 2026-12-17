window.V = window.V || {};
// Configuração da compilação. 'teste' liga as Fogueiras de Teste no menu principal (acesso direto a
// cada cenário, com salvamentos separados dos normais). A versão final de distribuição é gerada com
// teste: false (tools/build_all.sh --final), e o jogador começa do início da campanha.
V.CONFIG = { teste: false, versao: '2.9.2', build: 118 };   // build = versionCode do APK; a trava de atualização compara com o servidor
