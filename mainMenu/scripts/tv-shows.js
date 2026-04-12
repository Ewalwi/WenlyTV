document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const infoModal = document.getElementById('infoModal');
    const modalContentDetails = document.getElementById('modal-content-details');
    const closeModalInfo = document.querySelector('.close-modal-info');

    const endpoints = {
        trending: `${base_url}/trending/tv/week?api_key=${api_key}&language=fr-FR`,
        topRated: `${base_url}/tv/top_rated?api_key=${api_key}&language=fr-FR`,
        airingToday: `${base_url}/tv/airing_today?api_key=${api_key}&language=fr-FR`
    };

    const selectors = {
        trending: '.content-row:nth-child(1) .media-scroller',
        topRated: '.content-row:nth-child(2) .media-scroller',
        airingToday: '.content-row:nth-child(3) .media-scroller'
    };

    function fetchAndPopulate(endpoint, selector) {
        fetch(endpoint)
            .then(response => response.json())
            .then(data => {
                const shows = data.results;
                const container = document.querySelector(selector);
                container.innerHTML = ""; 

                shows.forEach((show, index) => {
                    if (index === 0 && selector === selectors.trending) {
                        updateHero(show);
                    }

                    const showCard = document.createElement("div");
                    showCard.classList.add("movie-card"); // Reusing the same class
                    showCard.id = show.id;
                    const isReleased = (show.vote_average || 0) > 0;
                    const playBtnHTML = isReleased ? `<button class="play-btn" data-id="${show.id}" data-type="tv" data-title="${show.name}"><i class="fas fa-play"></i></button>` : '';

                    showCard.innerHTML = `
                        <img src="https://image.tmdb.org/t/p/w500/${show.poster_path}" alt="${show.name}">
                        <a href="tv-series-details.html?id=${show.id}" class="poster-link"></a>
                        <div class="movie-card-overlay">
                            <h3>${show.name}</h3>
                            <div class="movie-card-rating">
                                <i class="fas fa-star"></i>
                                <span>${isReleased ? (show.vote_average || 0).toFixed(1) : 'Prochainement'}</span>
                            </div>
                            ${playBtnHTML}
                        </div>
                    `;
                    container.appendChild(showCard);
                });
            })
            .catch(error => console.error(`Error fetching ${selector}:`, error));
    }

    function updateHero(show) {
        const hero = document.querySelector('.hero');
        const heroBackground = hero.querySelector('.hero-background');
        const heroTitle = hero.querySelector('.hero-title');
        const heroDescription = hero.querySelector('.hero-description');
        const heroRating = hero.querySelector('.hero-rating');
        const heroRatingSpan = hero.querySelector('.hero-rating span');
        const heroReleaseYear = hero.querySelector('.hero-release-year');
        const seeDetailsBtn = hero.querySelector('.btn-see-details');

        // Remove skeletons
        hero.classList.remove('skeleton-loader');
        heroTitle.classList.remove('skeleton-loader');
        heroTitle.style.height = 'auto';
        heroTitle.style.minWidth = '0';
        
        if (heroRating) {
            heroRating.classList.remove('skeleton-loader');
            heroRating.style.height = 'auto';
            heroRating.style.width = 'auto';
        }
        
        if (heroReleaseYear) {
            heroReleaseYear.classList.remove('skeleton-loader');
            heroReleaseYear.style.height = 'auto';
            heroReleaseYear.style.width = 'auto';
        }

        if (heroDescription) {
            heroDescription.classList.remove('skeleton-loader');
            heroDescription.style.height = 'auto';
        }

        if (seeDetailsBtn) seeDetailsBtn.removeAttribute('disabled');

        heroBackground.style.backgroundImage = `url(https://image.tmdb.org/t/p/original/${show.backdrop_path})`;
        heroTitle.textContent = show.name;
        heroDescription.textContent = show.overview;
        
        if (heroRatingSpan) heroRatingSpan.textContent = (show.vote_average || 0).toFixed(1);
        if (heroReleaseYear) heroReleaseYear.textContent = new Date(show.first_air_date).getFullYear();

        if (seeDetailsBtn) {
            seeDetailsBtn.href = `tv-series-details.html?id=${show.id}`;
            seeDetailsBtn.classList.add('play-btn');
            seeDetailsBtn.dataset.id = show.id;
            seeDetailsBtn.dataset.type = 'tv';
            seeDetailsBtn.dataset.title = show.name;
        }
    }

    // This is now unused since the more info button is a direct link.
    // const closeModalInfo = document.querySelector('.close-modal-info');
    // if(closeModalInfo) {
    //     closeModalInfo.addEventListener('click', () => infoModal.style.display = 'none');
    //     window.addEventListener('click', (e) => {
    //         if (e.target === infoModal) {
    //             infoModal.style.display = 'none';
    //         }
    //     });
    // }

    window.addEventListener('scroll', () => {
        const header = document.querySelector('.header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Add handlePlayClick function for TV shows (for cards, not hero)
    function handlePlayClick(e) {
        const target = e.target.closest('.play-btn');
        if (!target) return;
        
        e.stopPropagation();
        
        const itemId = target.dataset.id;
        const itemType = target.dataset.type || 'tv';
        const itemTitle = target.dataset.title || '';

        // For series, play the first episode
        if (itemType === 'tv') {
            window.openVideoModal({
                id: itemId,
                type: 'tv',
                title: `${itemTitle} - S1 E1`,
                season: 1,
                episode: 1
            });
            return;
        }
    }

    document.addEventListener('click', handlePlayClick);
    
    fetchAndPopulate(endpoints.trending, selectors.trending);
    fetchAndPopulate(endpoints.topRated, selectors.topRated);
    fetchAndPopulate(endpoints.airingToday, selectors.airingToday);

    // Burger menu functionality
    const burgerMenu = document.querySelector('.burger-menu');
    const navPrimary = document.querySelector('.nav-primary');

    if (burgerMenu && navPrimary) {
        burgerMenu.addEventListener('click', () => {
            navPrimary.classList.toggle('active');
        });
    }
});
