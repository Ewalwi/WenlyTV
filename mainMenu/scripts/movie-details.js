// morereflix/mainMenu/scripts/movie-details.js

document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/original';
    const TMDB_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

    const params = new URLSearchParams(window.location.search);
    const movieId = params.get('id');

    const loadingSpinner = document.getElementById('loading-spinner');
    const movieDetailsContent = document.getElementById('movie-details-content');

    const backgroundContainer = document.getElementById('background-container');
    const moviePoster = document.getElementById('movie-poster');
    const movieTitle = document.getElementById('movie-title');
    const movieTagline = document.getElementById('movie-tagline');
    const movieRating = document.getElementById('movie-rating');
    const movieVoteCount = document.getElementById('movie-vote-count');
    const movieReleaseYear = document.getElementById('movie-release-year');
    const movieRuntime = document.getElementById('movie-runtime');
    const movieGenres = document.getElementById('movie-genres');
    const movieOverview = document.getElementById('movie-overview');
    const watchNowButton = document.getElementById('watch-now-button');
    const trailerButton = document.getElementById('trailer-button'); // Added
    const favoriteButton = document.getElementById('favorite-button');
    const favoriteIcon = document.getElementById('favorite-icon');
    const favoriteText = document.getElementById('favorite-text');
    
    const castSection = document.getElementById('cast-section');
    const castScroller = document.getElementById('cast-scroller');
    const similarSection = document.getElementById('similar-section');
    const similarScroller = document.getElementById('similar-scroller');

    const backButton = document.getElementById('back-button');

    backButton.addEventListener('click', () => {
        window.history.back();
    });

    let currentMovie = null;

    if (!movieId) {
        movieDetailsContent.innerHTML = '<p class="text-xl text-secondary" style="text-align: center; width: 100%;">Film non trouvé</p>';
        loadingSpinner.style.display = 'none';
        movieDetailsContent.style.display = 'block';
        return;
    }

    const fetchMovieDetails = async () => {
        try {
            const response = await fetch(`${base_url}/movie/${movieId}?api_key=${api_key}&append_to_response=credits,similar,videos`);
            const movie = await response.json();
            currentMovie = movie;

            renderMovieDetails(movie);
            checkIfFavorite();

            loadingSpinner.style.display = 'none';
            movieDetailsContent.style.display = 'flex'; // Use flex to match layout
        } catch (error) {
            console.error('Error fetching movie details:', error);
            loadingSpinner.style.display = 'none';
            movieDetailsContent.innerHTML = '<p class="text-xl text-secondary" style="text-align: center; width: 100%;">Erreur lors du chargement des détails du film.</p>';
            movieDetailsContent.style.display = 'block';
        }
    };
    
    const renderMovieDetails = (movie) => {
        document.title = `${movie.title} - Wenly TV`;
        // Background
        if (movie.backdrop_path) {
            backgroundContainer.style.backgroundImage = `url(${TMDB_IMAGE_BASE}${movie.backdrop_path})`;
        }

        // Poster
        moviePoster.src = movie.poster_path ? `${TMDB_POSTER_BASE}${movie.poster_path}` : '../ressources/Wenly TV_logo.png';
        moviePoster.alt = movie.title;
        
        // Details
        movieTitle.textContent = movie.title;
        movieTagline.textContent = movie.tagline || '';
        
        // Meta
        movieRating.textContent = movie.vote_average.toFixed(1);
        movieVoteCount.textContent = `(${movie.vote_count} votes)`;
        movieReleaseYear.textContent = new Date(movie.release_date).getFullYear();
        movieRuntime.textContent = `${movie.runtime} min`;

        // Genres
        movieGenres.innerHTML = '';
        movie.genres.forEach(genre => {
            const genreEl = document.createElement('span');
            genreEl.textContent = genre.name;
            movieGenres.appendChild(genreEl);
        });

        // Overview
        movieOverview.textContent = movie.overview;

        // Actions
        watchNowButton.addEventListener('click', (e) => {
            e.preventDefault();
            if (typeof window.openVideoModal === 'function') {
                window.openVideoModal({
                    id: movie.id,
                    type: 'movie',
                    title: movie.title
                });
            }
        });

        // Trailer Button
        const trailer = movie.videos && movie.videos.results.find(vid => vid.type === 'Trailer' && vid.site === 'YouTube');
        if (trailer) {
            trailerButton.style.display = 'inline-block'; // Show button
            trailerButton.addEventListener('click', () => {
                window.open(`https://www.youtube.com/watch?v=${trailer.key}`, '_blank');
            });
        } else {
            trailerButton.style.display = 'none'; // Hide button if no trailer
        }

        favoriteButton.addEventListener('click', toggleFavorite);
        
        // Cast
        if (movie.credits && movie.credits.cast && movie.credits.cast.length > 0) {
            castSection.style.display = 'block';
            castScroller.innerHTML = '';
            movie.credits.cast.slice(0, 10).forEach(actor => {
                const actorEl = document.createElement('div');
                actorEl.className = 'cast-member';
                actorEl.innerHTML = `
                    <div class="profile-image">
                        ${actor.profile_path ? `<img src="${TMDB_POSTER_BASE}${actor.profile_path}" alt="${actor.name}" loading="lazy">` : '<i class="fas fa-user fa-2x text-secondary"></i>'}
                    </div>
                    <p class="text-sm text-white font-semibold">${actor.name}</p>
                    <p class="text-xs text-secondary">${actor.character}</p>
                `;
                castScroller.appendChild(actorEl);
            });
        }
        
        // Similar Movies
        if (movie.similar && movie.similar.results && movie.similar.results.length > 0) {
            similarSection.style.display = 'block';
            similarScroller.innerHTML = '';
            movie.similar.results.slice(0, 8).forEach(similar => {
                const similarEl = document.createElement('a');
                similarEl.href = `./movie-details.html?id=${similar.id}`;
                similarEl.className = 'similar-movie-card';
                similarEl.innerHTML = `
                    <img src="${similar.poster_path ? TMDB_POSTER_BASE + similar.poster_path : '../ressources/Wenly TV_logo.png'}" alt="${similar.title}" loading="lazy">
                `;
                similarScroller.appendChild(similarEl);
            });
        }
    };

    const checkIfFavorite = () => {
        const favorites = JSON.parse(localStorage.getItem('myList') || '[]');
        const isFav = favorites.includes(currentMovie.id);
        updateFavoriteButton(isFav);
    };
    
    const toggleFavorite = () => {
        let favorites = JSON.parse(localStorage.getItem('myList') || '[]');
        const isFav = favorites.includes(currentMovie.id);
        
        if (isFav) {
            favorites = favorites.filter(id => id !== currentMovie.id);
        } else {
            favorites.push(currentMovie.id);
        }
        
        localStorage.setItem('myList', JSON.stringify(favorites));
        updateFavoriteButton(!isFav);
    };

    const updateFavoriteButton = (isFavorite) => {
        favoriteButton.classList.toggle('is-favorite', isFavorite);
        favoriteIcon.classList.toggle('fas', isFavorite); // solid
        favoriteIcon.classList.toggle('far', !isFavorite); // regular
        favoriteText.textContent = isFavorite ? 'Dans les favoris' : 'Ajouter aux favoris';
    };

    fetchMovieDetails();
});
