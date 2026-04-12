document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const container = document.getElementById('my-list-container');
    const myList = JSON.parse(localStorage.getItem('myList')) || [];

    if (myList.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 w-full" style="grid-column: 1 / -1;">
                <i class="fas fa-heart-broken fa-4x text-secondary mb-4" style="opacity: 0.2;"></i>
                <p class="text-xl text-secondary mb-6">Votre liste est vide pour le moment.</p>
                <a href="index.html" class="btn btn-primary">Découvrir du contenu</a>
            </div>
        `;
        return;
    }

    myList.forEach(movieId => {
        fetch(`${base_url}/movie/${movieId}?api_key=${api_key}`)
            .then(response => response.json())
            .then(movie => {
                const movieCard = document.createElement("div");
                movieCard.classList.add("movie-card");
                movieCard.id = movie.id;
                const isReleased = (movie.vote_average || 0) > 0;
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
            })
            .catch(error => console.error(`Error fetching movie ${movieId}:`, error));
    });

    window.addEventListener('scroll', () => {
        const header = document.querySelector('.header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    document.addEventListener('click', (e) => {
        handlePlayClick(e); // Keep the play button functionality
    });

    // Burger menu functionality
    const burgerMenu = document.querySelector('.burger-menu');
    const navPrimary = document.querySelector('.nav-primary');

    if (burgerMenu && navPrimary) {
        burgerMenu.addEventListener('click', () => {
            navPrimary.classList.toggle('active');
        });
    }

    function handlePlayClick(e) {
        const target = e.target.closest('.play-btn');
        if (!target) return;

        e.stopPropagation();

        const itemId = target.dataset.id;
        const itemType = target.dataset.type || 'movie'; // Get itemType
        const itemTitle = target.dataset.title || ''; // Get itemTitle

        if (typeof window.openVideoModal === 'function') {
            window.openVideoModal({
                id: itemId,
                type: itemType,
                title: itemTitle
            });
        }
    }
});
