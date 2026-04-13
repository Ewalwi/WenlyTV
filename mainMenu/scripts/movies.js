document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";

    const endpoints = {
        popular:  `${base_url}/movie/popular?api_key=${api_key}&language=fr-FR`,
        topRated: `${base_url}/movie/top_rated?api_key=${api_key}&language=fr-FR`,
        upcoming: `${base_url}/movie/upcoming?api_key=${api_key}&language=fr-FR`
    };

    const selectors = {
        popular:  '.content-row:nth-child(1) .media-scroller',
        topRated: '.content-row:nth-child(2) .media-scroller',
        upcoming: '.content-row:nth-child(3) .media-scroller'
    };

    /* ── Hero update ── */
    function updateHero(movie) {
        const heroBg    = document.getElementById('heroBg');
        const heroTitle = document.getElementById('heroTitle');
        const heroDesc  = document.getElementById('heroDesc');
        const heroMeta  = document.getElementById('heroMeta');
        const detailBtn = document.getElementById('heroDetailBtn');

        heroTitle?.classList.remove('skeleton-loader');
        heroDesc?.classList.remove('skeleton-loader');
        if (heroTitle) { heroTitle.style.height = 'auto'; heroTitle.style.minWidth = '0'; }
        if (heroDesc)  { heroDesc.style.height = 'auto'; }

        if (heroBg)    heroBg.style.backgroundImage = `url(https://image.tmdb.org/t/p/original/${movie.backdrop_path})`;
        if (heroTitle) heroTitle.textContent = movie.title;
        if (heroDesc)  heroDesc.textContent  = movie.overview;

        if (heroMeta) {
            const year   = movie.release_date ? new Date(movie.release_date).getFullYear() : '';
            const rating = (movie.vote_average || 0).toFixed(1);
            heroMeta.innerHTML = `
                <span class="hero-meta-item rating"><i class="fas fa-star"></i> ${rating}</span>
                <span class="hero-meta-sep">·</span>
                <span class="hero-meta-item">${year}</span>
                <span class="hero-meta-sep">·</span>
                <span class="hero-meta-item"><i class="fas fa-film"></i> Film</span>
            `;
        }

        if (detailBtn) {
            detailBtn.href = `movie-details.html?id=${movie.id}`;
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

                data.results.forEach((movie, index) => {
                    if (index === 0 && selector === selectors.popular) updateHero(movie);

                    const card = document.createElement('div');
                    card.className = 'movie-card';
                    card.id = movie.id;

                    const isReleased = (movie.vote_average || 0) > 0;
                    const playBtn = isReleased
                        ? `<button class="play-btn" data-id="${movie.id}" data-type="movie" data-title="${movie.title}"><i class="fas fa-play"></i></button>`
                        : '';

                    card.innerHTML = `
                        <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}" loading="lazy">
                        <a href="movie-details.html?id=${movie.id}" class="poster-link"></a>
                        <div class="movie-card-overlay">
                            <h3>${movie.title}</h3>
                            <div class="movie-card-rating">
                                <i class="fas fa-star"></i>
                                <span>${isReleased ? (movie.vote_average || 0).toFixed(1) : 'Bientôt'}</span>
                            </div>
                            <div class="movie-card-actions">${playBtn}</div>
                        </div>
                    `;
                    container.appendChild(card);
                });

                setupScrollerArrows();
            })
            .catch(err => console.error('movies fetch error:', err));
    }

    /* ── Scroller arrows ── */
    function setupScrollerArrows() {
        document.querySelectorAll('.media-scroller').forEach(scroller => {
            if (scroller.parentElement.classList.contains('scroller-container')) return;
            const wrap = document.createElement('div');
            wrap.className = 'scroller-container';
            scroller.parentNode.insertBefore(wrap, scroller);
            wrap.appendChild(scroller);
            ['left','right'].forEach(dir => {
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
            window.openVideoModal({ id: target.dataset.id, type: target.dataset.type || 'movie', title: target.dataset.title || '' });
        }
    });

    fetchAndPopulate(endpoints.popular,  selectors.popular);
    fetchAndPopulate(endpoints.topRated, selectors.topRated);
    fetchAndPopulate(endpoints.upcoming, selectors.upcoming);
});
