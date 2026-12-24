/* ---------- contagem de partidas ----------
   Cada aparelho recebe um número aleatório, sem nenhum dado da pessoa. */
let currentPlay = Promise.resolve(null);
function deviceId() {
  try {
    let id = localStorage.getItem('fuga-id');
    if (!id) localStorage.setItem('fuga-id', (id = crypto.randomUUID()));
    return id;
  } catch (e) {
    return null;
  }
}
function startPlay() {
  const id = online() && deviceId();
  currentPlay = id
    ? rpc('log_play', { p_device: id, p_car: save.car })
        .then((r) => r.json())
        .catch(() => null)
    : Promise.resolve(null);
}
async function endPlay(why) {
  const result = { p_score: Math.floor(score), p_duration: Math.floor(T), p_kills: kills, p_reason: why };
  const id = await currentPlay;
  if (id) rpc('log_end', { p_id: id, ...result }).catch(() => {});
}
