/* Configuração do modo online (login, coleção, loja Pix, PvP e Hall da Fama).
   Preencha com os dados do SEU projeto Supabase: painel do Supabase > Project Settings > API.
   - url:   "Project URL"            (ex.: https://abcdefghijkl.supabase.co)
   - chave: "anon public" / "publishable key"  (é pública por natureza; a segurança fica nas regras do banco)
   NUNCA coloque aqui a "service_role" / "secret key" nem o token do Mercado Pago.
   Com url vazia, o site funciona normalmente e as páginas online mostram "em breve". */
window.ONLINE = {
  url: 'https://wntwyslxbosokhrhblgt.supabase.co',
  chave: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndudHd5c2x4Ym9zb2tocmhibGd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjYzMjUsImV4cCI6MjExMTc0MjMyNX0.AZk-1YLKExZTGTJSoZ47lTTbv_UKyeYBoo38WJy-a9Q',
  // links de download de A Origem mostrados no Vaníres Lobby (vazios = "em breve"); arquivos grandes ficam fora do site
  // link direto do Drive (baixa na hora, sem a página do Drive). Para atualizar o jogo, suba uma "nova versão" do mesmo
  // arquivo no Drive (Gerenciar versões): o id não muda e o link continua valendo.
  downloads: {
    windows: 'https://drive.usercontent.google.com/download?id=1ttx7x36iB3cNCM5mqYYC352Z8XEJKzyf&export=download&confirm=t',   // v2.9.1
    android: 'https://drive.usercontent.google.com/download?id=1bJHhyM3ACO1iMjZodF-zWwgABrmTqPty&export=download&confirm=t',   // v2.9.1
  },
  contato: '', // opcional: e-mail ou página oficial de atendimento, mostrado nos Termos e na Privacidade
};
