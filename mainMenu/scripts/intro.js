// Création des particules dynamiques
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    const particleCount = 30;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 2 + 's';
        particle.style.animationDuration = (Math.random() * 2 + 1) + 's';
        particlesContainer.appendChild(particle);
    }
}

function playIntroSound() {
    const audio = new Audio('../ressources/jingleNetflix.mp3');
    audio.volume = 0.5;
    audio.play().catch(error => {
        console.error('Erreur lors de la lecture du son d\'intro:', error);
    });
}

function startMorereflixIntro() {
    createParticles();
    playIntroSound();

    setTimeout(() => {
        const introContainer = document.getElementById('introContainer');
        introContainer.classList.add('fade-out');
    }, 5000);
}