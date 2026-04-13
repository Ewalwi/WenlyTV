document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";

    const endpoints = {
        trending: `${base_url}/trending/tv/week?api_key=${api_key}&language=fr-FR`,
        topRated: `${base_url}/tv/top_rated?api_key=${api_key}&language=fr-FR`,
        airingToday: `${base_url}/tv/airing_today?api_key=${api_key}&language=fr-FR`
    };

    const selectors = {
        trending:    '.content-row:nth-child(1) .media-scroller',
        topRated:    '.content-row:nth-child(2) .media-scroller',
        airingToday: '.content-row:nth-child(3) .media-scroller'
    };

    /* ── Hero update (compatible avec le nouveau HTML) ── */
    function updateHero(show) {
        const hero       = document.querySelector('.hero');
        const heroBg     = document.getElementById('heroBg');
        const heroTitle  = document.getElementById('heroTitle');
        const heroDesc   = document.getElementById('heroDesc');
        const heroMeta   = document.getElementById('heroMeta');
        const detailBtn  = document.getElementById('heroDetailBtn');

        if (!hero) return;

        // Retirer les squelettes
        heroTitle?.classList.remove('skeleton-loader');
        heroDesc?.classList.remove('skeleton-loader');
        if (heroTitle) { heroTitle.style.height = 'auto'; heroTitle.style.minWidth = '0'; }
        if (heroDesc)  { heroDesc.style.height = 'auto'; }

        if (heroBg)    heroBg.style.backgroundImage = `url(https://image.tmdb.org/t/p/original/${show.backdrop_path})`;
        if (heroTitle) heroTitle.textContent = show.name;
        if (heroDesc)  heroDesc.textContent  = show.overview;

        if (heroMeta) {
            const year = show.first_air_date ? new Date(show.first_air_date).getFullYear() : '';
            const rating = (show.vote_average || 0).toFixed(1);
            heroMeta.innerHTML = `
                <span class="hero-meta-item rating"><i class="fas fa-star"></i> ${rating}</span>
                <span class="hero-meta-sep">·</span>
                <span class="hero-meta-item">${year}</span>
                <span class="hero-meta-sep">·</span>
                <span class="hero-meta-item"><i class="fas fa-tv"></i> Série</span>
            `;
        }

        if (detailBtn) {
            detailBtn.href = `tv-series-details.html?id=${show.id}`;
            detailBtn.removeAttribute('disabled');
        }
    }

    /* ── Populate scroller ── */
    function fetchAndPopulate(endpoint, selector) {
        fetch(endpoint)
            .then(r => r.json())
            .then(data => {
                const container = document.querySelector(selector);
                if (!container) return;
                container.innerHTML = '';

                data.results.forEach((show, index) => {
                    if (index === 0 && selector === selectors.trending) updateHero(show);

                    const card = document.createElement('div');
                    card.className = 'movie-card';
                    card.id = show.id;

                    const isReleased = (show.vote_average || 0) > 0;
                    const playBtn = isReleased
                        ? `<button class="play-btn" data-id="${show.id}" data-type="tv" data-title="${show.name}"><i class="fas fa-play"></i></button>`
                        : '';

                    card.innerHTML = `
                        <img src="https://image.tmdb.org/t/p/w500/${show.poster_path}" alt="${show.name}" loading="lazy">
                        <a href="tv-series-details.html?id=${show.id}" class="poster-link"></a>
                        <div class="movie-card-overlay">
                            <h3>${show.name}</h3>
                            <div class="movie-card-rating">
                                <i class="fas fa-star"></i>
                                <span>${isReleased ? (show.vote_average || 0).toFixed(1) : 'Bientôt'}</span>
                            </div>
                            <div class="movie-card-actions">${playBtn}</div>
                        </div>
                    `;
                    container.appendChild(card);
                });

                setupScrollerArrows();
            })
            .catch(err => console.error('tv-shows fetch error:', err));
    }

    /* ── Scroller arrows ── */
    function setupScrollerArrows() {
        document.querySelectorAll('.media-scroller').forEach(scroller => {
            if (scroller.parentElement.classList.contains('scroller-container')) return;
            const wrap = document.createElement('div');
            wrap.className = 'scroller-container';
            scroller.parentNode.insertBefore(wrap, scroller);
            wrap.appendChild(scroller);

            ['left', 'right'].forEach(dir => {
                const btn = document.createElement('button');
                btn.className = `scroller-arrow ${dir}`;
                btn.innerHTML = `<i class="fas fa-chevron-${dir}"></i>`;
                btn.addEventListener('click', () => scroller.scrollBy({ left: dir === 'right' ? window.innerWidth * 0.8 : -window.innerWidth * 0.8, behavior: 'smooth' }));
                wrap.appendChild(btn);
            });
        });
    }

    /* ── Play click ── */
    document.addEventListener('click', e => {
        const target = e.target.closest('.play-btn');
        if (!target) return;
        e.stopPropagation();
        if (typeof window.openVideoModal === 'function') {
            window.openVideoModal({
                id:     target.dataset.id,
                type:   target.dataset.type || 'tv',
                title:  `${target.dataset.title} — S1 E1`,
                season: 1, episode: 1
            });
        }
    });

    fetchAndPopulate(endpoints.trending,    selectors.trending);
    fetchAndPopulate(endpoints.topRated,    selectors.topRated);
    fetchAndPopulate(endpoints.airingToday, selectors.airingToday);
});
