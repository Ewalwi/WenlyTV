/**
 * WENLY TV — Système de statistiques
 * Toutes les données viennent du localStorage.
 *
 * Schéma localStorage :
 *   wenlyWatchHistory  → [{id, type, title, watchedAt, genres?, runtime?}]
 *   myList             → [id, id, ...]          (favoris)
 *   wenlyGenreMap      → {id: [{id, name}]}      (cache genres TMDB)
 *   wenly_join_date    → "YYYY-MM-DD"
 */

document.addEventListener('DOMContentLoaded', async () => {

    const API_KEY   = 'a52f6108185b562ee1c073ed022fba44';
    const BASE      = 'https://api.themoviedb.org/3';
    const IMG       = 'https://image.tmdb.org/t/p/w500';

    /* ═══════════════════════════════════════════════════════
       HELPERS localStorage
    ═══════════════════════════════════════════════════════ */
    const ls = {
        get: (k, def = null) => {
            try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; }
            catch { return def; }
        },
        set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
    };

    /* Date d'inscription */
    if (!ls.get('wenly_join_date')) {
        ls.set('wenly_join_date', new Date().toISOString().split('T')[0]);
    }

    /* ═══════════════════════════════════════════════════════
       LECTURE DES DONNÉES
    ═══════════════════════════════════════════════════════ */
    const history  = ls.get('wenlyWatchHistory', []);
    const favIds   = ls.get('myList', []);
    const joinDate = ls.get('wenly_join_date');

    /* Afficher la date */
    const joinEl = document.getElementById('join-date');
    if (joinEl) {
        joinEl.textContent = `Membre depuis le ${new Date(joinDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    }

    /* ═══════════════════════════════════════════════════════
       ÉTAT VIDE
    ═══════════════════════════════════════════════════════ */
    if (history.length === 0 && favIds.length === 0) {
        document.querySelector('.stats-grid').innerHTML = '';
        document.getElementById('cta-section').style.display = 'flex';
        return;
    }

    /* ═══════════════════════════════════════════════════════
       ENRICHISSEMENT TMDB (genres + runtime)
    ═══════════════════════════════════════════════════════ */
    let genreMap = ls.get('wenlyGenreMap', {});

    async function enrichItem(item) {
        if (genreMap[item.id]) return genreMap[item.id];
        try {
            const url = item.type === 'tv'
                ? `${BASE}/tv/${item.id}?api_key=${API_KEY}&language=fr-FR`
                : `${BASE}/movie/${item.id}?api_key=${API_KEY}&language=fr-FR`;
            const r   = await fetch(url);
            const d   = await r.json();
            const info = {
                id:          d.id,
                title:       d.title || d.name,
                poster_path: d.poster_path,
                vote_average: d.vote_average,
                genres:      d.genres || [],
                runtime:     d.runtime || (d.episode_run_time?.[0] ?? 45),
                media_type:  item.type
            };
            genreMap[item.id] = info;
            ls.set('wenlyGenreMap', genreMap);
            return info;
        } catch {
            return null;
        }
    }

    /* Enrichir les favoris + les 30 derniers vus */
    const toEnrich = [
        ...history.slice(-30).map(h => ({ id: h.id, type: h.type })),
        ...favIds.map(id => ({ id, type: 'movie' })) // on essaie movie, on corrige si null plus bas
    ];
    // Dédupe
    const seen = new Set();
    const uniqueEnrich = toEnrich.filter(x => { if (seen.has(x.id)) return false; seen.add(x.id); return true; });

    await Promise.all(uniqueEnrich.map(enrichItem));

    /* ═══════════════════════════════════════════════════════
       CALCULS STATISTIQUES
    ═══════════════════════════════════════════════════════ */

    // --- Temps total ---
    const totalWatched = history.length;
    let totalMinutes = 0;
    history.forEach(h => {
        const cached = genreMap[h.id];
        totalMinutes += cached?.runtime ?? (h.type === 'tv' ? 45 : 110);
    });
    const totalHours = Math.floor(totalMinutes / 60);
    const totalDays  = (totalMinutes / 1440).toFixed(1);

    // --- Genres favoris (depuis tout l'historique) ---
    const genreCount = {};
    history.forEach(h => {
        const cached = genreMap[h.id];
        (cached?.genres || []).forEach(g => {
            genreCount[g.name] = (genreCount[g.name] || 0) + 1;
        });
    });
    // Compléter avec les favoris
    favIds.forEach(id => {
        const cached = genreMap[id];
        (cached?.genres || []).forEach(g => {
            genreCount[g.name] = (genreCount[g.name] || 0) + 0.5; // poids moindre
        });
    });
    const topGenres = Object.entries(genreCount)
        .sort(([,a],[,b]) => b - a)
        .slice(0, 6);

    // --- Favoris enrichis ---
    const favDetails = favIds
        .map(id => genreMap[id])
        .filter(Boolean);

    const totalFavs   = favDetails.length;
    const favMovies   = favDetails.filter(x => x.media_type === 'movie').length;
    const favSeries   = favDetails.filter(x => x.media_type === 'tv').length;

    const avgRating = favDetails.length > 0
        ? (favDetails.reduce((s, x) => s + (x.vote_average || 0), 0) / favDetails.length).toFixed(1)
        : '—';

    // Top rated favoris
    const topRated = [...favDetails]
        .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
        .slice(0, 8);

    // Streak (jours consécutifs)
    const watchDays = [...new Set(history.map(h => h.watchedAt?.split('T')[0]).filter(Boolean))].sort();
    let streak = 0, maxStreak = 0, cur = 0;
    for (let i = 0; i < watchDays.length; i++) {
        if (i === 0) { cur = 1; }
        else {
            const diff = (new Date(watchDays[i]) - new Date(watchDays[i-1])) / 86400000;
            cur = diff === 1 ? cur + 1 : 1;
        }
        maxStreak = Math.max(maxStreak, cur);
    }
    // Streak actuel
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const lastDay = watchDays[watchDays.length - 1];
    if (lastDay === today || lastDay === yesterday) streak = cur; else streak = 0;

    // Activité par heure (depuis watchedAt)
    const hourBuckets = new Array(24).fill(0);
    history.forEach(h => {
        if (h.watchedAt) hourBuckets[new Date(h.watchedAt).getHours()]++;
    });
    const peakHour = hourBuckets.indexOf(Math.max(...hourBuckets));

    /* ═══════════════════════════════════════════════════════
       RENDU — PETITES CARTES
    ═══════════════════════════════════════════════════════ */
    document.querySelector('.stats-grid').innerHTML = `
        <div class="stat-card-sm">
            <div class="stat-icon"><i class="fas fa-play"></i></div>
            <h3>Titres vus</h3>
            <p class="stat-value">${totalWatched}</p>
            <p class="stat-subtitle">${favMovies} films · ${favSeries} séries en favoris</p>
        </div>
        <div class="stat-card-sm">
            <div class="stat-icon"><i class="fas fa-clock"></i></div>
            <h3>Temps total</h3>
            <p class="stat-value">${totalHours}<span style="font-size:1.2rem;font-weight:400;color:var(--gray-3)">h</span></p>
            <p class="stat-subtitle">${totalDays} jours de visionnage</p>
        </div>
        <div class="stat-card-sm">
            <div class="stat-icon"><i class="fas fa-heart"></i></div>
            <h3>Favoris</h3>
            <p class="stat-value">${totalFavs}</p>
            <p class="stat-subtitle">Note moy. <strong style="color:var(--gold)">${avgRating}</strong> ★</p>
        </div>
        <div class="stat-card-sm">
            <div class="stat-icon"><i class="fas fa-fire"></i></div>
            <h3>Streak actuel</h3>
            <p class="stat-value">${streak}<span style="font-size:1.2rem;font-weight:400;color:var(--gray-3)">j</span></p>
            <p class="stat-subtitle">Record : ${maxStreak} jour${maxStreak > 1 ? 's' : ''}</p>
        </div>
    `;

    /* ═══════════════════════════════════════════════════════
       RENDU — GENRES
    ═══════════════════════════════════════════════════════ */
    const genreContainer = document.getElementById('top-genres-container');
    if (genreContainer) {
        if (topGenres.length === 0) {
            genreContainer.innerHTML = '<p style="color:var(--gray-3);font-size:0.9rem;">Regardez du contenu pour voir vos genres.</p>';
        } else {
            const max = topGenres[0][1];
            genreContainer.innerHTML = topGenres.map(([name, count], i) => `
                <div class="progress-item">
                    <div class="progress-info">
                        <div style="display:flex;align-items:center;gap:0.75rem;">
                            <span style="color:var(--red);font-weight:700;font-size:0.8rem;min-width:1.5rem;">0${i+1}</span>
                            <span style="font-weight:500;">${name}</span>
                        </div>
                        <span style="color:var(--gray-3);font-size:0.82rem;">${Math.floor(count)} fois</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill" style="width:0%" data-width="${Math.round((count/max)*100)}%"></div>
                    </div>
                </div>
            `).join('');
            // Animer les barres
            requestAnimationFrame(() => {
                document.querySelectorAll('.progress-bar-fill[data-width]').forEach(el => {
                    el.style.transition = 'width 1.2s cubic-bezier(0,0,0.2,1)';
                    el.style.width = el.dataset.width;
                });
            });
        }
    }

    /* ═══════════════════════════════════════════════════════
       RENDU — ACTIVITÉ PAR HEURE
    ═══════════════════════════════════════════════════════ */
    const activityCard = document.querySelector('.stat-card-lg:first-of-type');
    if (activityCard && history.length > 0) {
        // On remplace la section genres par un bloc à 2 colonnes dans la lg-grid
        // La colonne droite reçoit l'heure de pointe + heatmap simplifiée
        const peakLabel = peakHour < 6 ? 'Nuit' : peakHour < 12 ? 'Matin' : peakHour < 18 ? 'Après-midi' : 'Soirée';
        const peakIcon  = peakHour < 6 ? '🌙' : peakHour < 12 ? '☀️' : peakHour < 18 ? '🌤️' : '🌆';

        // Injecter info dans la card genres (après le titre)
        const genresTitle = activityCard.querySelector('h2');
        if (genresTitle) {
            const peakDiv = document.createElement('div');
            peakDiv.style.cssText = 'display:flex;align-items:center;gap:0.75rem;margin-bottom:1.5rem;padding:1rem;background:var(--dark-3);border-radius:10px;border:1px solid var(--glass-border);';
            peakDiv.innerHTML = `
                <span style="font-size:1.5rem;">${peakIcon}</span>
                <div>
                    <p style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--gray-3);margin-bottom:0.2rem;">Heure de pointe</p>
                    <p style="font-size:1rem;font-weight:700;">${peakHour}h–${peakHour+1}h <span style="color:var(--gray-3);font-weight:400;font-size:0.85rem;">(${peakLabel})</span></p>
                </div>
            `;
            genresTitle.after(peakDiv);
        }
    }

    /* ═══════════════════════════════════════════════════════
       RENDU — SUCCÈS
    ═══════════════════════════════════════════════════════ */
    const achievements = [
        { icon: '🎬', title: 'Premier pas',    desc: 'Premier visionnage',      unlocked: totalWatched >= 1 },
        { icon: '🍿', title: 'Cinéphile',       desc: '10 titres regardés',      unlocked: totalWatched >= 10 },
        { icon: '📺', title: 'Binge-watcher',   desc: '25 titres regardés',      unlocked: totalWatched >= 25 },
        { icon: '🏆', title: 'Expert',           desc: '50 titres regardés',      unlocked: totalWatched >= 50 },
        { icon: '🌟', title: 'Légende',          desc: '100 titres regardés',     unlocked: totalWatched >= 100 },
        { icon: '❤️', title: 'Collectionneur',   desc: '10 favoris',              unlocked: totalFavs >= 10 },
        { icon: '🔥', title: 'Sur une lancée',   desc: 'Streak de 3 jours',       unlocked: maxStreak >= 3 },
        { icon: '⚡', title: 'Addicted',         desc: 'Streak de 7 jours',       unlocked: maxStreak >= 7 },
        { icon: '⏱️', title: 'Marathonien',      desc: '48h de visionnage',       unlocked: totalHours >= 48 },
        { icon: '🌙', title: 'Oiseau de nuit',   desc: 'Regarder après minuit',   unlocked: peakHour >= 0 && peakHour < 5 },
        { icon: '🎭', title: 'Éclectique',       desc: '5 genres différents',     unlocked: topGenres.length >= 5 },
        { icon: '🎯', title: 'Exigeant',         desc: 'Note moy. ≥ 7.5',         unlocked: parseFloat(avgRating) >= 7.5 },
    ];

    const achContainer = document.getElementById('achievements-container');
    if (achContainer) {
        achContainer.innerHTML = achievements.map(a => `
            <div class="achievement-card ${a.unlocked ? 'unlocked' : ''}">
                <div class="icon">${a.icon}</div>
                <h3>${a.title}</h3>
                <p>${a.desc}</p>
                ${a.unlocked ? '<p style="color:var(--gold);font-size:0.68rem;margin-top:0.4rem;font-weight:600;">DÉBLOQUÉ</p>' : ''}
            </div>
        `).join('');
    }

    /* ═══════════════════════════════════════════════════════
       RENDU — TOP RATED FAVORIS
    ═══════════════════════════════════════════════════════ */
    if (topRated.length > 0) {
        const section = document.getElementById('top-rated-section');
        if (section) {
            section.style.display = 'block';
            document.getElementById('top-rated-container').innerHTML = topRated.map(item => `
                <a href="${item.media_type === 'tv' ? 'tv-series-details.html' : 'movie-details.html'}?id=${item.id}"
                   class="top-rated-item" title="${item.title}">
                    <img src="${item.poster_path ? IMG + item.poster_path : ''}" alt="${item.title}" loading="lazy" />
                    <div style="position:absolute;bottom:0;left:0;right:0;padding:0.4rem 0.5rem;
                                background:linear-gradient(to top,rgba(0,0,0,0.85),transparent);">
                        <span style="display:flex;align-items:center;gap:0.25rem;font-size:0.72rem;color:var(--gold);font-weight:600;">
                            <i class="fas fa-star"></i> ${(item.vote_average||0).toFixed(1)}
                        </span>
                    </div>
                </a>
            `).join('');
        }
    }

    /* ═══════════════════════════════════════════════════════
       RENDU — GRAPHE D'ACTIVITÉ HEBDOMADAIRE
    ═══════════════════════════════════════════════════════ */
    renderWeeklyActivity();

    function renderWeeklyActivity() {
        if (history.length === 0) return;

        // 8 dernières semaines
        const WEEKS = 8;
        const now = new Date();
        const buckets = Array.from({ length: WEEKS }, (_, i) => {
            const start = new Date(now);
            start.setDate(now.getDate() - (WEEKS - 1 - i) * 7);
            start.setHours(0,0,0,0);
            const end = new Date(start);
            end.setDate(start.getDate() + 7);
            return { label: `S-${WEEKS-1-i}`, start, end, count: 0 };
        });
        buckets[WEEKS-1].label = 'Cette sem.';

        history.forEach(h => {
            if (!h.watchedAt) return;
            const d = new Date(h.watchedAt);
            for (const b of buckets) if (d >= b.start && d < b.end) { b.count++; break; }
        });

        const maxCount = Math.max(...buckets.map(b => b.count), 1);

        // Injecter dans la page — après la lg-grid
        const lgGrid = document.querySelector('.lg-grid');
        if (!lgGrid) return;

        const section = document.createElement('div');
        section.className = 'stat-card-lg';
        section.style.cssText = 'margin: 0 5rem 2rem; grid-column: 1 / -1;';
        section.innerHTML = `
            <h2><i class="fas fa-chart-bar" style="color:var(--red)"></i> Activité des 8 dernières semaines</h2>
            <div style="display:flex;align-items:flex-end;gap:0.6rem;height:120px;">
                ${buckets.map(b => {
                    const pct = Math.round((b.count / maxCount) * 100);
                    return `
                        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:0.4rem;height:100%;">
                            <div style="flex:1;width:100%;display:flex;align-items:flex-end;">
                                <div class="activity-bar"
                                     data-height="${pct}%"
                                     style="width:100%;height:0%;border-radius:6px 6px 0 0;
                                            background:${pct > 60 ? 'var(--red)' : pct > 30 ? 'rgba(229,9,20,0.55)' : 'var(--dark-4)'};
                                            transition:height 1s cubic-bezier(0,0,0.2,1);
                                            min-height:4px;">
                                </div>
                            </div>
                            <span style="font-size:0.62rem;color:var(--gray-3);text-align:center;white-space:nowrap;">${b.label}</span>
                            ${b.count > 0 ? `<span style="font-size:0.65rem;color:var(--white);font-weight:600;">${b.count}</span>` : '<span style="font-size:0.65rem;color:transparent;">0</span>'}
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        lgGrid.after(section);

        // Animer les barres
        requestAnimationFrame(() => {
            document.querySelectorAll('.activity-bar[data-height]').forEach(el => {
                el.style.height = el.dataset.height;
            });
        });
    }

    /* ═══════════════════════════════════════════════════════
       RENDU FINAL
    ═══════════════════════════════════════════════════════ */
    // Cacher CTA, afficher le contenu
    document.getElementById('cta-section').style.display = 'none';

});
