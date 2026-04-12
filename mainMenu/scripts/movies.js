document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const infoModal = document.getElementById('infoModal');
    const modalContentDetails = document.getElementById('modal-content-details');
    const closeModalInfo = document.querySelector('.close-modal-info');

    const endpoints = {
        popular: `${base_url}/movie/popular?api_key=${api_key}`,
        topRated: `${base_url}/movie/top_rated?api_key=${api_key}`,
        upcoming: `${base_url}/movie/upcoming?api_key=${api_key}`
    };

    const selectors = {
        popular: '.content-row:nth-child(1) .media-scroller',
        topRated: '.content-row:nth-child(2) .media-scroller',
        upcoming: '.content-row:nth-child(3) .media-scroller'
    };

    function fetchAndPopulate(endpoint, selector) {
        fetch(endpoint)
            .then(response => response.json())
            .then(data => {
                const movies = data.results;
                const container = document.querySelector(selector);
                container.innerHTML = ""; 

                movies.forEach((movie, index) => {
                    if (index === 0 && selector === selectors.popular) {
                        updateHero(movie);
                    }

                    const movieCard = document.createElement("div");
                    movieCard.classList.add("movie-card");
                    movieCard.id = movie.id;
                    const isReleased = movie.vote_average > 0;
                    const playBtnHTML = isReleased ? `<button class="play-btn" data-id="${movie.id}" data-type="movie" data-title="${movie.title}"><i class="fas fa-play"></i></button>` : '';

                    movieCard.innerHTML = `
                        <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}">
                        <a href="movie-details.html?id=${movie.id}" class="poster-link"></a>
                        <div class="movie-card-overlay">
                            <h3>${movie.title}</h3>
                            <div class="movie-card-rating">
                                <i class="fas fa-star"></i>
                                <span>${isReleased ? (movie.vote_average || 0).toFixed(1) : 'Prochainement'}</span>
                            </div>
                            ${playBtnHTML}
                        </div>
                    `;
                    const endpoints = {
                        popular: `${base_url}/movie/popular?api_key=${api_key}&language=fr-FR`,
                        topRated: `${base_url}/movie/top_rated?api_key=${api_key}&language=fr-FR`,
                        upcoming: `${base_url}/movie/upcoming?api_key=${api_key}&language=fr-FR`
                    };
                    ...
                    function updateHero(movie) {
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

                        heroBackground.style.backgroundImage = `url(https://image.tmdb.org/t/p/original/${movie.backdrop_path})`;
                        heroTitle.textContent = movie.title;
                        heroDescription.textContent = movie.overview;

                        if (heroRatingSpan) heroRatingSpan.textContent = (movie.vote_average || 0).toFixed(1);
                        if (heroReleaseYear) heroReleaseYear.textContent = new Date(movie.release_date).getFullYear();

                        if (seeDetailsBtn) {
                            seeDetailsBtn.href = `movie-details.html?id=${movie.id}`;
                            // Also enable direct play for hero
                            seeDetailsBtn.classList.add('play-btn');
                            seeDetailsBtn.dataset.id = movie.id;
                            seeDetailsBtn.dataset.type = 'movie';
                            seeDetailsBtn.dataset.title = movie.title;
                        }
                    }


    function handlePlayClick(e) {
        const target = e.target.closest('.play-btn');
        if (!target) return;
        
        e.stopPropagation();
        
        const itemId = target.dataset.id;
        const itemType = target.dataset.type || 'movie';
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
    
    window.addEventListener('scroll', () => {
        const header = document.querySelector('.header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    fetchAndPopulate(endpoints.popular, selectors.popular);
    fetchAndPopulate(endpoints.topRated, selectors.topRated);
    fetchAndPopulate(endpoints.upcoming, selectors.upcoming);

    // Burger menu functionality
    const burgerMenu = document.querySelector('.burger-menu');
    const navPrimary = document.querySelector('.nav-primary');

    if (burgerMenu && navPrimary) {
        burgerMenu.addEventListener('click', () => {
            navPrimary.classList.toggle('active');
        });
    }
});