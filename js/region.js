/* ---------- clima da região ----------
   A partida começa com o tempo que faz lá fora: chuva, neblina ou calor. No automático o servidor descobre a
   região na hora e não guarda nada; aqui a resposta fica só na memória e some quando o jogo fecha */
const REGIONS = `Rio Branco/AC|Cruzeiro do Sul/AC|Maceió/AL|Arapiraca/AL|Macapá/AP|Manaus/AM|Parintins/AM|Tefé/AM|Salvador/BA|Feira de Santana/BA|Vitória da Conquista/BA|Ilhéus/BA|Porto Seguro/BA|Barreiras/BA|Juazeiro/BA|Fortaleza/CE|Juazeiro do Norte/CE|Sobral/CE|Brasília/DF|Vitória/ES|Linhares/ES|Cachoeiro de Itapemirim/ES|Goiânia/GO|Rio Verde/GO|Catalão/GO|São Luís/MA|Imperatriz/MA|Balsas/MA|Cuiabá/MT|Sinop/MT|Rondonópolis/MT|Campo Grande/MS|Dourados/MS|Corumbá/MS|Três Lagoas/MS|Belo Horizonte/MG|Uberlândia/MG|Juiz de Fora/MG|Montes Claros/MG|Governador Valadares/MG|Poços de Caldas/MG|Varginha/MG|Teófilo Otoni/MG|Patos de Minas/MG|Belém/PA|Santarém/PA|Marabá/PA|Altamira/PA|João Pessoa/PB|Campina Grande/PB|Patos/PB|Curitiba/PR|Londrina/PR|Maringá/PR|Cascavel/PR|Foz do Iguaçu/PR|Ponta Grossa/PR|Guarapuava/PR|Recife/PE|Caruaru/PE|Petrolina/PE|Garanhuns/PE|Teresina/PI|Parnaíba/PI|Picos/PI|Rio de Janeiro/RJ|Campos dos Goytacazes/RJ|Volta Redonda/RJ|Petrópolis/RJ|Cabo Frio/RJ|Natal/RN|Mossoró/RN|Porto Alegre/RS|Caxias do Sul/RS|Pelotas/RS|Santa Maria/RS|Passo Fundo/RS|Uruguaiana/RS|Porto Velho/RO|Ji-Paraná/RO|Vilhena/RO|Boa Vista/RR|Florianópolis/SC|Joinville/SC|Blumenau/SC|Chapecó/SC|Criciúma/SC|Lages/SC|São Paulo/SP|Campinas/SP|Santos/SP|São José dos Campos/SP|Sorocaba/SP|Ribeirão Preto/SP|São José do Rio Preto/SP|Bauru/SP|Presidente Prudente/SP|Araçatuba/SP|Franca/SP|Aracaju/SE|Itabaiana/SE|Palmas/TO|Araguaína/TO|Gurupi/TO`.split('|').map((v, id) => ({ id, name: v.split('/')[0], uf: v.split('/')[1] }));
const SKIES = { chuva: 'chovendo', neblina: 'com neblina', nevasca: 'nevando', limpo: 'sem chuva' };
let outside = null, // { sky, temp, city, at }
  regionPick = 'auto';
try {
  regionPick = localStorage.getItem('fuga-clima') || 'auto';
} catch (e) {}
async function lookOutside() {
  if (regionPick === 'nao') return (outside = null);
  if (outside && performance.now() - outside.at < 25 * 60000) return;
  try {
    const res = await fetch(RANKING.url + '/functions/v1/clima', {
        method: 'POST',
        headers: { apikey: RANKING.key, 'Content-Type': 'application/json' },
        body: JSON.stringify(regionPick === 'auto' ? {} : { region: +regionPick }),
        signal: AbortSignal.timeout(20000),
      }),
      r = await res.json();
    outside = r.sky ? { sky: r.sky, temp: r.temp, city: r.city, at: performance.now() } : null;
  } catch (e) {
    /* sem internet o clima é sorteado */
  }
  if (state === 'menu') sky.melt = heat() * 0.6;
  regionNote();
}
/* 0 até 26 graus; no máximo a partir de 34 */
const heat = () => (outside ? clamp((outside.temp - 26) / 8, 0, 1) : 0);
function regionNote() {
  $('regionNow').textContent = regionPick === 'nao' ? 'Desligado: o clima é sorteado.' : outside ? 'Agora em ' + outside.city + ': ' + outside.temp + '°, ' + SKIES[outside.sky] + '.' : 'Sem resposta agora: o clima é sorteado.';
}
{
  const pick = $('region'),
    option = (value, text, to = pick) => {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = text;
      to.append(o);
    };
  option('auto', 'Automático');
  option('nao', 'Desligado');
  for (const uf of [...new Set(REGIONS.map((r) => r.uf))].sort()) {
    const g = document.createElement('optgroup');
    g.label = uf;
    for (const r of REGIONS) if (r.uf === uf) option(String(r.id), r.name, g);
    pick.append(g);
  }
  pick.value = regionPick;
  pick.onchange = () => {
    regionPick = pick.value;
    outside = null;
    try {
      localStorage.setItem('fuga-clima', regionPick);
    } catch (e) {}
    $('regionNow').textContent = 'Olhando o céu…';
    lookOutside().then(regionNote);
  };
}
