document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";

    const endpoints = {
        trending: `${base_url}/trending/movie/week?api_key=${api_key}`,
        newReleases: `${base_url}/movie/now_playing?api_key=${api_key}`,
        scifi: `${base_url}/discover/movie?api_key=${api_key}&with_genres=878`
    };

    const selectors = {
        trending: '.content-row:nth-child(1) .media-scroller',
        newReleases: '.content-row:nth-child(2) .media-scroller',
        scifi: '.content-row:nth-child(3) .media-scroller'
    };

    let myList = JSON.parse(localStorage.getItem('myList')) || [];
    let watchedMovies = JSON.parse(localStorage.getItem('watchedMovies')) || [];
    let currentHeroMovie = null;

    console.log("Initial myList:", myList);
    console.log("Initial watchedMovies:", watchedMovies);

    async function fetchMovieDetails(movieId) {
        const response = await fetch(`${base_url}/movie/${movieId}?api_key=${api_key}`);
        const data = await response.json();
        return data;
    }

    async function getRecommendations() {
        const recommendedMovies = new Set();
        const movieGenres = new Set();

        // 1. Get genres from watched movies
        for (const movieId of watchedMovies) {
            const movie = await fetchMovieDetails(movieId);
            if (movie && movie.genres) {
                movie.genres.forEach(genre => movieGenres.add(genre.id));
            }
        }
        console.log("Genres from watched movies:", Array.from(movieGenres));

        // 2. Fetch movies based on genres
        for (const genreId of movieGenres) {
            const response = await fetch(`${base_url}/discover/movie?api_key=${api_key}&with_genres=${genreId}&sort_by=popularity.desc`);
            const data = await response.json();
            data.results.forEach(movie => {
                if (!watchedMovies.includes(movie.id)) { // Avoid recommending already watched movies
                    recommendedMovies.add(movie);
                }
            });
        }
        console.log("Genre-based recommended movies count:", recommendedMovies.size);


        // 3. Fallback to popular movies if not enough recommendations
        if (recommendedMovies.size < 10) { // Aim for at least 10 recommendations
            console.log("Not enough recommendations, falling back to trending movies.");
            const response = await fetch(endpoints.trending); // Use trending as a fallback
            const data = await response.json();
            data.results.forEach(movie => {
                if (!watchedMovies.includes(movie.id)) {
                    recommendedMovies.add(movie);
                }
            });
        }
        
        return Array.from(recommendedMovies).slice(0, 20); // Limit to 20 recommendations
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

            movieCard.innerHTML = `
                <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}">
                <div class="movie-card-overlay">
                    <h3>${movie.title}</h3>
                    <div class="movie-card-rating">
                        <i class="fas fa-star"></i>
                        <span>${movie.vote_average.toFixed(1)}</span>
                    </div>
                    <button class="play-btn" data-id="${movie.id}" data-type="movie" data-title="${movie.title}"><i class="fas fa-play"></i></button>
                    <button class="add-to-list-btn" data-id="${movie.id}"><i class="fas ${iconClass}"></i></button>
                    <a href="movie-details.html?id=${movie.id}" class="more-info-btn" data-id="${movie.id}" data-type="movie"><i class="fas fa-info-circle"></i></a>
                </div>
            `;
            container.appendChild(movieCard);
        });
        console.log(`Populated ${recommendations.length} recommendations.`);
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
                console.log(`Received ${movies.length} movies for selector: ${selector}`);
                const container = document.querySelector(selector);
                if (!container) {
                    console.error(`Container not found for selector: ${selector}`);
                    return;
                }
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

                    movieCard.innerHTML = `
                        <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}">
                        <div class="movie-card-overlay">
                            <h3>${movie.title}</h3>
                            <div class="movie-card-rating">
                                <i class="fas fa-star"></i>
                                <span>${movie.vote_average.toFixed(1)}</span>
                            </div>
                            <button class="play-btn" data-id="${movie.id}" data-type="movie" data-title="${movie.title}"><i class="fas fa-play"></i></button>
                            <button class="add-to-list-btn" data-id="${movie.id}"><i class="fas ${iconClass}"></i></button>
                            <a href="movie-details.html?id=${movie.id}" class="more-info-btn" data-id="${movie.id}" data-type="movie"><i class="fas fa-info-circle"></i></a>
                        </div>
                    `;
                    container.appendChild(movieCard);
                });
                console.log(`Populated ${movies.length} movies for selector: ${selector}.`);
            })
            .catch(error => console.error(`Error fetching ${selector}:`, error));
    }

    function updateHero(movie) {
        currentHeroMovie = movie;
        const hero = document.querySelector('.hero');
        const heroBackground = hero.querySelector('.hero-background');
        const heroTitle = hero.querySelector('.hero-title');
        const heroDescription = hero.querySelector('.hero-description');
        const heroWenlyTitle = hero.querySelector('.hero-wenly-title');
        const heroFilmIcon = hero.querySelector('.hero-film-icon');
        const heroRatingSpan = hero.querySelector('.hero-rating span');
        const heroReleaseYear = hero.querySelector('.hero-release-year');
        const playBtn = hero.querySelector('.btn-primary');
        const moreInfoBtn = hero.querySelector('.btn-secondary');

        heroBackground.style.backgroundImage = `url(https://image.tmdb.org/t/p/original/${movie.backdrop_path})`;
        heroTitle.textContent = movie.title;
        heroDescription.textContent = movie.overview;

        // Set Wenly TV logo and title, if they exist
        if (heroWenlyTitle) heroWenlyTitle.textContent = "WENLY TV";
        if (heroFilmIcon) heroFilmIcon.style.display = 'inline-block'; // Or apply relevant class

        // Set rating and release year
        if (heroRatingSpan) heroRatingSpan.textContent = movie.vote_average.toFixed(1);
        if (heroReleaseYear) heroReleaseYear.textContent = new Date(movie.release_date).getFullYear();


        playBtn.dataset.id = movie.id;
        playBtn.dataset.type = "movie";
        playBtn.dataset.title = movie.title;

        moreInfoBtn.dataset.id = movie.id;
        moreInfoBtn.dataset.type = "movie";
    }

    function handleMyListClick(e) {
        const target = e.target.closest('.add-to-list-btn');
        if (!target) return;

        const movieId = parseInt(target.dataset.id);
        const icon = target.querySelector('i');

        if (myList.includes(movieId)) {
            myList = myList.filter(id => id !== movieId);
            icon.classList.remove('fa-check');
            icon.classList.add('fa-plus');
        } else {
            myList.push(movieId);
            icon.classList.remove('fa-plus');
            icon.classList.add('fa-check');
        }

        localStorage.setItem('myList', JSON.stringify(myList));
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

        // Add to watched movies
        if (itemType === 'movie' && !watchedMovies.includes(itemId)) {
            watchedMovies.push(itemId);
            localStorage.setItem('watchedMovies', JSON.stringify(watchedMovies));
            populateRecommendations(); // Refresh recommendations
        }

        if (typeof window.openVideoModal === 'function') {
            window.openVideoModal({
                id: itemId,
                type: itemType,
                title: itemTitle
            });
        }
    }
    
    document.addEventListener('click', handlePlayClick);
    document.addEventListener('click', handleMyListClick);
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
    fetchAndPopulate(endpoints.scifi, selectors.scifi);
    populateRecommendations(); // Call to populate recommendations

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