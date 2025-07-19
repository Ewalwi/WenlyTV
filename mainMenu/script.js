document.addEventListener('DOMContentLoaded', () => {
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Navbar scroll effect
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(0, 0, 0, 0.98)';
            navbar.style.boxShadow = '0 2px 20px rgba(229, 9, 20, 0.3)';
        } else {
            navbar.style.background = 'rgba(0, 0, 0, 0.95)';
            navbar.style.boxShadow = 'none';
        }
    });

    // Interactive content items
    document.querySelectorAll('.content-item').forEach(item => {
        item.addEventListener('click', function() {
            // Simulate opening content
            this.style.transform = 'scale(1.1)';
            this.style.background = 'linear-gradient(135deg, #e50914, #ff4757)';
            
            setTimeout(() => {
                this.style.transform = 'scale(1.05)';
                this.style.background = 'linear-gradient(135deg, #333, #444)';
            }, 200);
            
            // Show notification
            showNotification(`Opening "${this.querySelector('h4').textContent}"...`);
        });
    });

    // Category cards interaction
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', function() {
            const title = this.querySelector('.category-title').textContent;
            showNotification(`Exploring ${title}...`);
        });
    });

    // Notification system
    function showNotification(message) {
        const notification = document.createElement('div');
        notification.style.position = 'fixed';
        notification.style.top = '100px';
        notification.style.right = '20px';
        notification.style.background = 'linear-gradient(45deg, #e50914, #ff4757)';
        notification.style.color = 'white';
        notification.style.padding = '1rem 2rem';
        notification.style.borderRadius = '10px';
        notification.style.zIndex = '10000';
        notification.style.animation = 'slideIn 0.3s ease-out';
        notification.style.boxShadow = '0 10px 30px rgba(229, 9, 20, 0.3)';
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // Add dynamic styles for animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);

    // Dynamic background particles effect
    function createParticle() {
        for (let i = 0; i < 5; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: fixed;
                width: 2px;
                height: 2px;
                background: rgba(229, 9, 20, 0.45);
                border-radius: 50%;
                pointer-events: none;
                z-index: 1;
                animation: float 10s linear infinite;
            `;
            
            particle.style.left = Math.random() * 100 + 'vw';
            particle.style.top = '100vh';
            
            document.body.appendChild(particle);
        }
        
        setTimeout(() => {
            if (document.body.contains(particle)) {
                document.body.removeChild(particle);
            }
        }, 10000);
    }

    // Create particles periodically
    setInterval(createParticle, 2000);

    // Add floating animation to particles
    const particleStyle = document.createElement('style');
    particleStyle.textContent = `
        @keyframes float {
            0% { transform: translateY(0) rotate(0deg); opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { transform: translateY(-100vh) rotate(360deg); opacity: 0; }
        }
    `;
    document.head.appendChild(particleStyle);

    // Welcome message
    showNotification("Welcome to Morereflix ! 🎬");
});
