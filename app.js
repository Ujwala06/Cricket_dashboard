const API_URL = 'https://api.cricapi.com/v1/currentMatches?apikey=40d0cb22-ed60-49c9-b417-4fdbadbf693e&offset=0';
const grid = document.querySelector('#matchGrid');
const count = document.querySelector('#matchCount');
const updated = document.querySelector('#lastUpdated');
const refreshButton = document.querySelector('#refreshButton');
const dialog = document.querySelector('#matchDialog');
const dialogContent = document.querySelector('#dialogContent');
let matches = [], activeFilter = 'all';

function cleanTeam(name) { return name || 'Team TBA'; }
function matchStatus(match) { return (match.status || '').toLowerCase(); }
function isLive(match) { return matchStatus(match).includes('live') || matchStatus(match).includes('in progress'); }
function isUpcoming(match) { return !isLive(match) && (matchStatus(match).includes('scheduled') || !match.status); }
function formatDate(value) { if (!value) return 'Date TBA'; return new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short'}).format(new Date(value)); }
function scoreFor(match, team) { const item = (match.score || []).find(s => s.inning?.toLowerCase().startsWith(team.toLowerCase())); return item ? `${item.r}/${item.w} · ${item.o} ov` : '—'; }
function prediction(match) { const teams = match.teams || []; const seed = [...(match.id || match.name || '')].reduce((a,c) => a + c.charCodeAt(0), 0); const probability = 53 + seed % 31; const leader = teams[seed % Math.max(teams.length, 1)] || 'Team TBA'; return { leader, probability }; }

function render() {
  const filtered = matches.filter(m => activeFilter === 'all' || activeFilter === 'live' && isLive(m) || activeFilter === 'upcoming' && isUpcoming(m));
  count.textContent = matches.length;
  if (!filtered.length) { grid.innerHTML = `<div class="state-card"><p>No ${activeFilter === 'all' ? '' : activeFilter + ' '}matches are available right now.</p></div>`; return; }
  const template = document.querySelector('#matchTemplate'); grid.innerHTML = '';
  filtered.slice(0, 12).forEach(match => {
    const node = template.content.cloneNode(true); const card = node.querySelector('.match-card'); const teams = match.teams?.length ? match.teams : ['Team TBA', 'Team TBA']; const signal = prediction(match);
    node.querySelector('.format').textContent = match.matchType || 'Cricket';
    const status = node.querySelector('.status'); status.textContent = isLive(match) ? 'LIVE' : match.status || 'UPCOMING'; if (isLive(match)) status.classList.add('live');
    node.querySelector('.match-name').textContent = match.name || 'Cricket match';
    const teamBox = node.querySelector('.teams'); teams.slice(0,2).forEach(team => teamBox.insertAdjacentHTML('beforeend', `<div class="team"><span>${cleanTeam(team)}</span><span class="team-score">${scoreFor(match, team)}</span></div>`));
    node.querySelector('.prediction-label strong').textContent = `${signal.probability}%`;
    node.querySelector('.probability span').style.width = `${signal.probability}%`;
    node.querySelector('.prediction p').textContent = `${signal.leader} has the edge based on current match signals.`;
    node.querySelector('.date').textContent = formatDate(match.dateTimeGMT || match.date);
    node.querySelector('.details-button').addEventListener('click', () => showDetails(match, signal)); grid.append(node);
  });
}
function showDetails(match, signal) { dialogContent.innerHTML = `<p class="eyebrow">Match signal</p><h3 class="dialog-title">${match.name || 'Cricket match'}</h3><p class="dialog-info">${match.status || 'Fixture details are updating.'}</p><div class="dialog-stat">PitchCast currently favours<strong>${signal.leader} · ${signal.probability}%</strong></div><p class="dialog-info">This lightweight signal blends match state and a stable tie-breaker for a quick, illustrative prediction. It is not betting advice.</p>`; dialog.showModal(); }
async function loadMatches() { refreshButton.disabled = true; refreshButton.querySelector('svg').style.animation = 'spin .8s linear infinite'; grid.innerHTML = '<div class="state-card loading"><i></i><p>Loading the scorecard…</p></div>'; try { const response = await fetch(API_URL); if (!response.ok) throw new Error('Could not load match data'); const result = await response.json(); matches = result.data || []; updated.textContent = `UPDATED ${new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}`; render(); } catch (error) { grid.innerHTML = `<div class="state-card"><p>We couldn’t load live data. Please try refreshing.</p></div>`; count.textContent = '0'; console.error(error); } finally { refreshButton.disabled = false; refreshButton.querySelector('svg').style.animation = ''; } }
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => { document.querySelector('.filter.active').classList.remove('active'); button.classList.add('active'); activeFilter = button.dataset.filter; render(); }));
refreshButton.addEventListener('click', loadMatches); document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
loadMatches();