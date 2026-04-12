document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";

    const endpoints = {
        trending: `${base_url}/trending/movie/week?api_key=${api_key}&language=fr-FR`,
        newReleases: `${base_url}/movie/now_playing?api_key=${api_key}&language=fr-FR`,
        frenchCinema: `${base_url}/discover/movie?api_key=${api_key}&with_original_language=fr&sort_by=popularity.desc&language=fr-FR`,
        scifi: `${base_url}/discover/movie?api_key=${api_key}&with_genres=878&language=fr-FR`,
        action: `${base_url}/discover/movie?api_key=${api_key}&with_genres=28&language=fr-FR`,
        comedy: `${base_url}/discover/movie?api_key=${api_key}&with_genres=35&language=fr-FR`,
        horror: `${base_url}/discover/movie?api_key=${api_key}&with_genres=27&language=fr-FR`,
        drama: `${base_url}/discover/movie?api_key=${api_key}&with_genres=18&language=fr-FR`,
        thriller: `${base_url}/discover/movie?api_key=${api_key}&with_genres=53&language=fr-FR`
    };

    const selectors = {
        continueWatching: '#continue-watching-scroller',
        trending: '.content-row:nth-child(2) .media-scroller',
        newReleases: '.content-row:nth-child(3) .media-scroller',
        frenchCinema: '.content-row:nth-child(4) .media-scroller',
        scifi: '.content-row:nth-child(5) .media-scroller',
        action: '.content-row:nth-child(6) .media-scroller',
        comedy: '.content-row:nth-child(7) .media-scroller',
        horror: '.content-row:nth-child(8) .media-scroller',
        drama: '.content-row:nth-child(9) .media-scroller',
        thriller: '.content-row:nth-child(10) .media-scroller'
    };

    let myList = JSON.parse(localStorage.getItem('myList')) || [];
    let wenlyWatchHistory = JSON.parse(localStorage.getItem('wenlyWatchHistory') || '[]');
    let currentHeroMovie = null;

    async function fetchMovieDetails(movieId) {
        const response = await fetch(`${base_url}/movie/${movieId}?api_key=${api_key}&language=fr-FR`);
        if (!response.ok) return null;
        return await response.json();
    }

    async function fetchSeriesDetails(seriesId) {
        const response = await fetch(`${base_url}/tv/${seriesId}?api_key=${api_key}&language=fr-FR`);
        if (!response.ok) return null;
        return await response.json();
    }

    async function getRecommendations() {
        const recommendedMovies = new Set();
        const allGenres = new Set();

        const watchedMovieIds = wenlyWatchHistory.filter(item => item.type === 'movie').map(item => item.id);
        const favoriteIds = (JSON.parse(localStorage.getItem('myList')) || []);
        
        const sourceIds = [...new Set([...watchedMovieIds, ...favoriteIds])];

        console.log("Source IDs for recommendations:", sourceIds);

        // 1. Get genres from watched and favorite content
        const detailPromises = sourceIds.map(async (id) => {
            const movie = await fetchMovieDetails(id);
            if (movie && movie.genres) return movie.genres;
            const series = await fetchSeriesDetails(id);
            if (series && series.genres) return series.genres;
            return null;
        });

        const genreArrays = await Promise.all(detailPromises);
        genreArrays.forEach(genres => {
            if (genres) {
                genres.forEach(genre => allGenres.add(genre.id));
            }
        });

        console.log("Genres from watched & favorites:", Array.from(allGenres));

        const exclusionIds = new Set(sourceIds);

        // 2. Fetch movies based on combined genres
        if (allGenres.size > 0) {
            const genreQuery = Array.from(allGenres).join('|'); // OR logic for genres
            const response = await fetch(`${base_url}/discover/movie?api_key=${api_key}&with_genres=${genreQuery}&sort_by=popularity.desc&page=1`);
            const data = await response.json();
            data.results.forEach(movie => {
                if (!exclusionIds.has(movie.id)) {
                    recommendedMovies.add(movie);
                }
            });
        }
        console.log("Genre-based recommended movies count:", recommendedMovies.size);

        // 3. Fallback to popular movies if not enough recommendations
        if (recommendedMovies.size < 10) {
            console.log("Not enough recommendations, falling back to trending movies.");
            const response = await fetch(endpoints.trending);
            const data = await response.json();
            data.results.forEach(movie => {
                if (!exclusionIds.has(movie.id)) {
                    recommendedMovies.add(movie);
                }
            });
        }
        
        const sortedRecommendations = Array.from(recommendedMovies).sort((a, b) => b.popularity - a.popularity);
        
        return sortedRecommendations.slice(0, 20); // Limit to 20 recommendations
    }

    async function populateRecommendations() {
        console.log("Populating recommendations...");
        const recommendations = await getRecommendations();
        console.log("Fetched recommendations:", recommendations);
        const container = document.querySelector('#recommended-scroller');
        if (!container) {
            console.error("Recommended scroller container not found!");
            return;
        }
        container.innerHTML = "";

        recommendations.forEach(movie => {
            const movieCard = document.createElement("div");
            movieCard.classList.add("movie-card");
            movieCard.id = movie.id;

            const isAdded = myList.includes(movie.id);
            const iconClass = isAdded ? 'fa-check' : 'fa-plus';

            const isReleased = movie.vote_average > 0;
            const playBtnHTML = isReleased ? `<button class="play-btn" data-id="${movie.id}" data-type="movie" data-title="${movie.title}"><i class="fas fa-play"></i></button>` : '';

            movieCard.innerHTML = `
                <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}">
                <a href="movie-details.html?id=${movie.id}" class="poster-link"></a>
                <div class="movie-card-overlay">
                    <h3>${movie.title}</h3>
                    <div class="movie-card-rating">
                        <i class="fas fa-star"></i>
                        <span>${isReleased ? movie.vote_average.toFixed(1) : 'Prochainement'}</span>
                    </div>
                    ${playBtnHTML}
                </div>
            `;
            container.appendChild(movieCard);
        });
        console.log(`Populated ${recommendations.length} recommendations.`);
    }

    async function populateContinueWatching() {
        console.log("Populating continue watching...");
        const container = document.querySelector('#continue-watching-scroller');
        if (!container) {
            console.error("Continue watching scroller container not found!");
            return;
        }
        container.innerHTML = "";

        // Sort by most recently watched (last item in history array has most recent watchedAt)
        const itemsToDisplay = [...wenlyWatchHistory].sort((a, b) => new Date(b.watchedAt) - new Date(a.watchedAt)).slice(0, 10); // Display up to 10 most recent

        if (itemsToDisplay.length === 0) {
            container.innerHTML = '<p class="text-secondary" style="padding: 1rem 3rem;">Start watching to see your history here!</p>';
            return;
        }

        for (const historyItem of itemsToDisplay) {
            let itemDetails;
            if (historyItem.type === 'movie') {
                itemDetails = await fetchMovieDetails(historyItem.id);
            } else if (historyItem.type === 'tv') {
                itemDetails = await fetchSeriesDetails(historyItem.id);
            }

            if (itemDetails && itemDetails.poster_path) {
                const itemCard = document.createElement("div");
                itemCard.classList.add("movie-card");
                itemCard.id = itemDetails.id;

                const isAdded = myList.includes(itemDetails.id);
                const iconClass = isAdded ? 'fa-check' : 'fa-plus';

                const detailPageUrl = historyItem.type === 'movie' ? `movie-details.html?id=${itemDetails.id}` : `tv-series-details.html?id=${itemDetails.id}`;

                const isReleased = (itemDetails.vote_average || 0) > 0;
                const playBtnHTML = isReleased ? `<button class="play-btn" data-id="${historyItem.id}" data-type="${historyItem.type}" data-title="${itemDetails.title || itemDetails.name}"><i class="fas fa-play"></i></button>` : '';

                itemCard.innerHTML = `
                    <img src="https://image.tmdb.org/t/p/w500/${itemDetails.poster_path}" alt="${itemDetails.title || itemDetails.name}">
                    <a href="${detailPageUrl}" class="poster-link"></a>
                    <div class="movie-card-overlay">
                        <h3>${itemDetails.title || itemDetails.name}</h3>
                        <div class="movie-card-rating">
                            <i class="fas fa-star"></i>
                            <span>${isReleased ? (itemDetails.vote_average || 0).toFixed(1) : 'Prochainement'}</span>
                        </div>
                        ${playBtnHTML}
                    </div>
                `;
                container.appendChild(itemCard);
            }
        }
        console.log(`Populated ${itemsToDisplay.length} items in Continue Watching.`);
    }

    function setupScrollerArrows() {
        const scrollers = document.querySelectorAll('.media-scroller');
        scrollers.forEach(scroller => {
            // Check if already wrapped
            if (scroller.parentElement.classList.contains('scroller-container')) return;

            const container = document.createElement('div');
            container.className = 'scroller-container';
            scroller.parentNode.insertBefore(container, scroller);
            container.appendChild(scroller);

            const leftArrow = document.createElement('button');
            leftArrow.className = 'scroller-arrow left';
            leftArrow.innerHTML = '<i class="fas fa-chevron-left"></i>';
            
            const rightArrow = document.createElement('button');
            rightArrow.className = 'scroller-arrow right';
            rightArrow.innerHTML = '<i class="fas fa-chevron-right"></i>';

            container.appendChild(leftArrow);
            container.appendChild(rightArrow);

            leftArrow.addEventListener('click', () => {
                scroller.scrollBy({ left: -window.innerWidth * 0.8, behavior: 'smooth' });
            });

            rightArrow.addEventListener('click', () => {
                scroller.scrollBy({ left: window.innerWidth * 0.8, behavior: 'smooth' });
            });
        });
    }

    function fetchAndPopulate(endpoint, selector) {
        console.log(`Fetching and populating for selector: ${selector} from endpoint: ${endpoint}`);
        fetch(endpoint)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                const movies = data.results;
                const container = document.querySelector(selector);
                if (!container) return;
                container.innerHTML = ""; 

                movies.forEach((movie, index) => {
                    if (index === 0 && selector === selectors.trending) {
                        updateHero(movie);
                    }

                    const movieCard = document.createElement("div");
                    movieCard.classList.add("movie-card");
                    movieCard.id = movie.id;

                    const isAdded = myList.includes(movie.id);
                    const iconClass = isAdded ? 'fa-check' : 'fa-plus';

                    const isReleased = movie.vote_average > 0;
                    const playBtnHTML = isReleased ? `<button class="play-btn" data-id="${movie.id}" data-type="movie" data-title="${movie.title}"><i class="fas fa-play"></i></button>` : '';

                    movieCard.innerHTML = `
                        <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}">
                        <a href="movie-details.html?id=${movie.id}" class="poster-link"></a>
                        <div class="movie-card-overlay">
                            <h3>${movie.title}</h3>
                            <div class="movie-card-rating">
                                <i class="fas fa-star"></i>
                                <span>${isReleased ? movie.vote_average.toFixed(1) : 'Prochainement'}</span>
                            </div>
                            ${playBtnHTML}
                        </div>
                    `;
                    container.appendChild(movieCard);
                });
                setupScrollerArrows();
            })
            .catch(error => console.error(`Error fetching ${selector}:`, error));
    }

    async function surpriseMe() {
        const randomPage = Math.floor(Math.random() * 50) + 1;
        const response = await fetch(`${base_url}/discover/movie?api_key=${api_key}&language=fr-FR&sort_by=popularity.desc&page=${randomPage}`);
        const data = await response.json();
        const randomMovie = data.results[Math.floor(Math.random() * data.results.length)];
        
        if (typeof window.openVideoModal === 'function') {
            window.openVideoModal({
                id: randomMovie.id,
                type: 'movie',
                title: randomMovie.title
            });
        }
    }

    function updateHero(movie) {
        currentHeroMovie = movie;
        const hero = document.querySelector('.hero');
        const heroBackground = hero.querySelector('.hero-background');
        const heroTitle = hero.querySelector('.hero-title');
        const heroDescription = hero.querySelector('.hero-description');
        const heroRating = hero.querySelector('.hero-rating');
        const heroRatingSpan = hero.querySelector('.hero-rating span');
        const heroReleaseYear = hero.querySelector('.hero-release-year');
        const playBtn = hero.querySelector('.btn-play');
        const moreInfoBtn = hero.querySelector('.btn-more-info');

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

        if (playBtn) playBtn.disabled = false;
        if (moreInfoBtn) moreInfoBtn.disabled = false;

        heroBackground.style.backgroundImage = `url(https://image.tmdb.org/t/p/original/${movie.backdrop_path})`;
        heroTitle.textContent = movie.title;
        heroDescription.textContent = movie.overview;

        if (heroRatingSpan) heroRatingSpan.textContent = movie.vote_average.toFixed(1);
        if (heroReleaseYear) heroReleaseYear.textContent = new Date(movie.release_date).getFullYear();

        playBtn.dataset.id = movie.id;
        playBtn.dataset.type = "movie";
        playBtn.dataset.title = movie.title;

        moreInfoBtn.dataset.id = movie.id;
        moreInfoBtn.dataset.type = "movie";
        
        // Add Surprise button if it doesn't exist
        if (!hero.querySelector('.btn-surprise')) {
            const surpriseBtn = document.createElement('button');
            surpriseBtn.className = 'btn btn-secondary btn-surprise';
            surpriseBtn.innerHTML = '<i class="fas fa-random"></i> Surprend moi !';
            surpriseBtn.style.marginLeft = '10px';
            surpriseBtn.addEventListener('click', surpriseMe);
            hero.querySelector('.hero-buttons').appendChild(surpriseBtn);
        }
    }

    function handleMoreInfoClick(e) {
        // This now only handles the hero button
        const target = e.target.closest('.btn-more-info');
        if (!target) return;

        const itemId = target.dataset.id;
        const itemType = target.dataset.type || 'movie';
        
        if (itemType === 'movie') {
            window.location.href = `movie-details.html?id=${itemId}`;
        }
        // For other types like 'tv', you might want to handle it differently in the future.
    }
    
    function handlePlayClick(e) {
        const target = e.target.closest('.btn-play, .play-btn');
        if (!target) return;
        
        e.stopPropagation();
        
        const itemId = parseInt(target.dataset.id);
        const itemType = target.dataset.type || 'movie';
        const itemTitle = target.dataset.title || '';

        // The videoplayer.js will handle updating wenlyWatchHistory when the modal is opened.
        // For now, no direct history update here.
        // We call populateRecommendations and populateContinueWatching on DOMContentLoaded.

        if (typeof window.openVideoModal === 'function') {
            window.openVideoModal({
                id: itemId,
                type: itemType,
                title: itemTitle
            });
        }
    }
    
    document.addEventListener('click', handlePlayClick);
    document.addEventListener('click', handleMoreInfoClick);

    window.addEventListener('scroll', () => {
        const header = document.querySelector('.header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    fetchAndPopulate(endpoints.trending, selectors.trending);
    fetchAndPopulate(endpoints.newReleases, selectors.newReleases);
    fetchAndPopulate(endpoints.frenchCinema, selectors.frenchCinema);
    fetchAndPopulate(endpoints.scifi, selectors.scifi);
    fetchAndPopulate(endpoints.action, selectors.action);
    fetchAndPopulate(endpoints.comedy, selectors.comedy);
    fetchAndPopulate(endpoints.horror, selectors.horror);
    fetchAndPopulate(endpoints.drama, selectors.drama);
    fetchAndPopulate(endpoints.thriller, selectors.thriller);
    populateRecommendations();
    populateContinueWatching();

    const homeSearchInput = document.getElementById('home-search-input');
    if (homeSearchInput) {
        homeSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && homeSearchInput.value.trim() !== '') {
                window.location.href = `search.html?q=${encodeURIComponent(homeSearchInput.value.trim())}`;
            }
        });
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