document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const searchInput = document.getElementById('search-input');
    const container = document.getElementById('search-results-container');
    const resultsTitle = document.getElementById('search-results-title');
    const filterBtns = document.querySelectorAll('.filter-btn');

    let currentFilter = 'all';

    function debounce(func, delay) {
        let timeout;
        return function(...args) {
            const context = this;
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(context, args), delay);
        };
    }

    function search() {
        const query = searchInput.value;
        let url;
        let isGenreSearch = currentFilter.startsWith('genre-');

            if (isGenreSearch) {
            const genreId = currentFilter.split('-')[1];
            const genreName = document.querySelector(`[data-filter="${currentFilter}"]`).textContent;
            resultsTitle.innerHTML = `<i class="fas fa-magic text-red"></i> Explorer : ${genreName}`;
            url = `${base_url}/discover/movie?api_key=${api_key}&with_genres=${genreId}&sort_by=popularity.desc&language=fr-FR`;
        } else {
            if (!query) {
                container.innerHTML = `
                    <div class="text-center py-12 w-full" style="grid-column: 1 / -1;">
                        <i class="fas fa-search fa-4x text-secondary mb-4" style="opacity: 0.2;"></i>
                        <p class="text-xl text-secondary">Commencez à taper pour rechercher un film ou une série...</p>
                    </div>
                `;
                resultsTitle.textContent = "";
                return;
            }
            resultsTitle.innerHTML = `<i class="fas fa-search text-red"></i> Résultats pour "${query}"`;
            url = `${base_url}/search/multi?api_key=${api_key}&query=${query}&language=fr-FR`;
            if (currentFilter !== 'all') {
                url = `${base_url}/search/${currentFilter}?api_key=${api_key}&query=${query}&language=fr-FR`;
            }
        }

        fetch(url)
            .then(response => response.json())
            .then(data => {
                container.innerHTML = "";
                if (data.results.length === 0) {
                    container.innerHTML = `
                        <div class="text-center py-12 w-full" style="grid-column: 1 / -1;">
                            <i class="fas fa-frown fa-4x text-secondary mb-4" style="opacity: 0.2;"></i>
                            <p class="text-xl text-secondary">Aucun résultat trouvé pour votre recherche.</p>
                        </div>
                    `;
                    return;
                }
                data.results.forEach(item => {
                    // For discover endpoint, media_type isn't present, so we set it to movie.
                    const itemType = isGenreSearch ? 'movie' : (item.media_type || currentFilter);
                    
                    // Filter out people from search results
                    if (item.poster_path && itemType !== 'person') {
                        const card = document.createElement("div");
                        card.classList.add("movie-card");
                        card.id = item.id;
                        card.dataset.type = itemType;

                        const detailUrl = itemType === 'movie' ? `movie-details.html?id=${item.id}` : `tv-series-details.html?id=${item.id}`;
                        const isReleased = (item.vote_average || 0) > 0;
                        const playBtnHTML = isReleased ? `<button class="play-btn" data-id="${item.id}" data-type="${itemType}" data-title="${item.title || item.name}"><i class="fas fa-play"></i></button>` : '';

                        card.innerHTML = `
                            <img src="https://image.tmdb.org/t/p/w500/${item.poster_path}" alt="${item.title || item.name}">
                            <a href="${detailUrl}" class="poster-link"></a>
                            <div class="movie-card-overlay">
                                <h3>${item.title || item.name}</h3>
                                <div class="movie-card-rating">
                                    <i class="fas fa-star"></i>
                                    <span>${isReleased ? (item.vote_average || 0).toFixed(1) : 'Prochainement'}</span>
                                </div>
                                ${playBtnHTML}
                            </div>
                        `;
                        container.appendChild(card);
                    }
                });
            })
            .catch(error => console.error('Error fetching search results:', error));
    }

    const debouncedSearch = debounce(search, 300); // 300ms debounce
    searchInput.addEventListener('input', debouncedSearch);

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            
            // If it's a genre search, clear the input to avoid confusion
            if (currentFilter.startsWith('genre-')) {
                searchInput.value = '';
            }
            
            search();
        });
    });

    window.addEventListener('scroll', () => {
        const header = document.querySelector('.header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    function handlePlayClick(e) {
        const target = e.target.closest('.play-btn');
        if (!target) return;

        e.stopPropagation();

        const itemId = target.dataset.id;
        const itemType = target.dataset.type;
        const itemTitle = target.dataset.title || '';

        if (typeof window.openVideoModal === 'function') {
            window.openVideoModal({
                id: itemId,
                type: itemType,
                title: itemTitle
            });
        }
    }

    document.addEventListener('click', handlePlayClick);

    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q');
    if (query) {
        searchInput.value = query;
        search();
    }

    // Burger menu functionality
    const burgerMenu = document.querySelector('.burger-menu');
    const navPrimary = document.querySelector('.nav-primary');

    if (burgerMenu && navPrimary) {
        burgerMenu.addEventListener('click', () => {
            navPrimary.classList.toggle('active');
        });
    }
});
